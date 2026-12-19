import prisma from '../../core/database/prisma';
import cacheService from '../../core/cache/cacheService';
import { BadRequestError, ForbiddenError } from '../../core/database/errors';
import { logger } from '../../core/logger/logger';
import { encryptData, decryptData, maskSensitive } from '../../shared/utils/crypto';
import { UpdateBusinessProfileSchema } from './businessProfile.validator';

const DEFAULT_TENANT_ID = 'default-tenant';
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

export function calculateProfileCompletion(profile: any): number {
  if (!profile) return 0;
  const milestones = [
    Boolean(profile.businessName),
    Boolean(profile.legalName || profile.ownerName),
    Boolean(profile.phone),
    Boolean(profile.email),
    Boolean(profile.addressLine1 && profile.city && profile.state),
    Boolean(profile.pincode),
    Boolean(profile.gstin),
    Boolean(profile.pan),
    Boolean(profile.bankName && (profile.accountNumberLast4 || profile.encryptedAccountNumber)),
    Boolean(profile.ifscCode),
    Boolean(profile.upiId),
    Boolean(profile.logoUrl),
    Boolean(profile.signatureUrl),
  ];
  const completed = milestones.filter(Boolean).length;
  return Math.round((completed / milestones.length) * 100);
}

export class BusinessProfileService {
  static async getProfile(
    tenantId: string,
    role: string | undefined,
    wantDecrypt: boolean,
    compact = false
  ) {
    const scopedTenant = tenantId || DEFAULT_TENANT_ID;
    const canDecrypt = role === 'admin' || role === 'manager';
    const cacheKey = compact
      ? 'profile:compact'
      : `profile:${canDecrypt && wantDecrypt ? 'full' : 'masked'}`;

    return cacheService.getOrSet(
      scopedTenant,
      cacheKey,
      async () => {
        if (compact) {
          const compactProfile = await prisma.businessProfile.findUnique({
            where: { tenantId: scopedTenant },
            select: {
              id: true,
              tenantId: true,
              businessName: true,
              state: true,
              stateCode: true,
              gstin: true,
              gstType: true,
              defaultGstRate: true,
              defaultHsn: true,
              invoicePrefix: true,
              defaultPrintSize: true,
            },
          });
          if (compactProfile) {
            return {
              ...compactProfile,
              defaultGstRate: Number(compactProfile.defaultGstRate),
            };
          }
        }

        let profile = await prisma.businessProfile.findUnique({
          where: { tenantId: scopedTenant },
        });

        if (!profile) {
          profile = await prisma.businessProfile.create({
            data: {
              tenantId: scopedTenant,
              businessName: 'Anshika Enterprises',
              legalName: 'Anshika Enterprises Private Limited',
              businessType: 'BOTH',
              businessCategory: 'Power & Solar Appliances',
              state: 'Uttar Pradesh',
              stateCode: '09',
              defaultGstRate: 18,
              invoicePrefix: 'INV',
              startingNumber: 1,
              defaultPrintSize: 'A4',
              showBankDetails: true,
              showSignature: true,
              termsAndConditions:
                '1. Goods once sold will not be taken back without original invoice.\n2. Warranty as per manufacturer terms.\n3. Subject to local jurisdiction.',
            },
          });
        }

        let resolvedAccountNumber = '';
        if (profile.encryptedAccountNumber) {
          if (canDecrypt && wantDecrypt) {
            resolvedAccountNumber = decryptData(profile.encryptedAccountNumber);
          } else {
            resolvedAccountNumber = profile.accountNumberLast4 ? `••••••••${profile.accountNumberLast4}` : '';
          }
        }

        return {
          ...profile,
          defaultGstRate: Number(profile.defaultGstRate),
          accountNumber: resolvedAccountNumber,
          maskedAccountNumber: profile.accountNumberLast4 ? `••••••••${profile.accountNumberLast4}` : '',
          encryptedAccountNumber: undefined,
          completionPercentage: calculateProfileCompletion(profile),
        };
      },
      { ttlSeconds: 600, tags: ['profile'] }
    );
  }

  static async updateProfile(tenantId: string, user: { _id?: string; role?: string } | undefined, payload: unknown) {
    const scopedTenant = tenantId || DEFAULT_TENANT_ID;

    if (user?.role !== 'admin' && user?.role !== 'manager') {
      throw new ForbiddenError('Access denied. Only Admins or Managers can configure the business profile.');
    }

    const parsed = UpdateBusinessProfileSchema.safeParse(payload);
    if (!parsed.success) {
      throw new BadRequestError('Validation failed', parsed.error.flatten().fieldErrors);
    }

    const data = parsed.data;
    const existing = await prisma.businessProfile.findUnique({ where: { tenantId: scopedTenant } });

    let needsReverification = existing?.needsReverification || false;
    if (existing && data.gstin && data.gstin !== existing.gstin) {
      needsReverification = true;
    }

    let encryptedAccountNumber = existing?.encryptedAccountNumber;
    let accountNumberLast4 = existing?.accountNumberLast4;

    if (data.accountNumber && data.accountNumber.trim() !== '') {
      if (!data.accountNumber.includes('•')) {
        encryptedAccountNumber = encryptData(data.accountNumber.trim());
        accountNumberLast4 = data.accountNumber.trim().slice(-4);
        if (existing?.accountNumberLast4 !== accountNumberLast4) {
          needsReverification = true;
        }
      }
    } else if (data.accountNumber === '') {
      encryptedAccountNumber = null;
      accountNumberLast4 = null;
    }

    const { accountNumber: _acct, ...updateFields } = data;

    const updated = await prisma.businessProfile.upsert({
      where: { tenantId: scopedTenant },
      create: {
        tenantId: scopedTenant,
        ...updateFields,
        encryptedAccountNumber,
        accountNumberLast4,
        needsReverification,
        updatedBy: user?._id || 'admin',
      },
      update: {
        ...updateFields,
        encryptedAccountNumber,
        accountNumberLast4,
        needsReverification,
        updatedBy: user?._id || 'admin',
      },
    });

    logger.info('Business profile updated successfully', {
      tenantId: scopedTenant,
      updatedBy: user?._id,
      businessName: updated.businessName,
      gstin: updated.gstin,
      maskedAccount: maskSensitive(accountNumberLast4),
      needsReverification,
    });

    await cacheService.delPattern(scopedTenant, 'profile*');

    return {
      message: 'Business profile saved successfully.',
      profile: {
        ...updated,
        defaultGstRate: Number(updated.defaultGstRate),
        accountNumber: accountNumberLast4 ? `••••••••${accountNumberLast4}` : '',
        maskedAccountNumber: accountNumberLast4 ? `••••••••${accountNumberLast4}` : '',
        encryptedAccountNumber: undefined,
        completionPercentage: calculateProfileCompletion(updated),
      },
    };
  }

  static validateUploadedAsset(role: string | undefined, imageBase64?: string, assetType?: string) {
    if (role !== 'admin' && role !== 'manager') {
      throw new ForbiddenError('Access denied. Insufficient permissions.');
    }

    if (!imageBase64 || !assetType) {
      throw new BadRequestError('Image data and assetType are required.');
    }

    if (!['logo', 'signature', 'qrCode'].includes(assetType)) {
      throw new BadRequestError('Invalid assetType. Must be logo, signature, or qrCode.');
    }

    if (imageBase64.length > 3 * 1024 * 1024) {
      throw new BadRequestError('Image size exceeds 2MB limit.');
    }

    const matches = imageBase64.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      throw new BadRequestError('Invalid base64 image data URL format.');
    }

    const mimeType = matches[1].toLowerCase();
    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
      throw new BadRequestError('Only secure PNG, JPEG, and WEBP raster image formats are permitted.');
    }

    return {
      url: imageBase64,
      assetType,
      message: 'Asset uploaded successfully.',
    };
  }
}
