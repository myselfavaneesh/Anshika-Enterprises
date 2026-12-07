import { MapPin } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import {
  BUSINESS_STATES,
  type BusinessProfileController,
} from '../../../controllers/useBusinessProfileController';

export function ContactAddressTab({ ctrl }: { ctrl: BusinessProfileController }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <MapPin className="w-4 h-4 text-indigo-600" /> Contact &amp; Physical Location
        </CardTitle>
        <CardDescription className="text-xs">
          Your registered office address establishes your Place of Business and GST state jurisdiction.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">
              Primary Contact Phone <span className="text-red-500">*</span>
            </label>
            <Input
              value={ctrl.phone}
              onChange={(e) => {
                ctrl.setPhone(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. +91 98765 43210"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Alternate Phone / WhatsApp</label>
            <Input
              value={ctrl.alternatePhone}
              onChange={(e) => {
                ctrl.setAlternatePhone(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. +91 98765 01234"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Official Email Address</label>
            <Input
              type="email"
              value={ctrl.email}
              onChange={(e) => {
                ctrl.setEmail(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. contact@anshika.com"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Website URL</label>
            <Input
              value={ctrl.website}
              onChange={(e) => {
                ctrl.setWebsite(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. https://www.anshikaenterprises.com"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">Address Line 1 (Shop / Street / Building)</label>
          <Input
            value={ctrl.addressLine1}
            onChange={(e) => {
              ctrl.setAddressLine1(e.target.value);
              ctrl.setIsDirty(true);
            }}
            placeholder="e.g. Shop No. 12, Main Market Road"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">Address Line 2 (Area / Landmark)</label>
          <Input
            value={ctrl.addressLine2}
            onChange={(e) => {
              ctrl.setAddressLine2(e.target.value);
              ctrl.setIsDirty(true);
            }}
            placeholder="e.g. Near Central Bank Branch"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">City</label>
            <Input
              value={ctrl.city}
              onChange={(e) => {
                ctrl.setCity(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. Varanasi"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">District</label>
            <Input
              value={ctrl.district}
              onChange={(e) => {
                ctrl.setDistrict(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. Varanasi"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">State (GST Code)</label>
            <select
              value={ctrl.state}
              onChange={(e) => ctrl.handleStateChange(e.target.value)}
              className="w-full h-9 rounded-md border bg-background px-3 py-1 text-xs"
            >
              {BUSINESS_STATES.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">PIN Code</label>
            <Input
              value={ctrl.pincode}
              maxLength={6}
              onChange={(e) => {
                ctrl.setPincode(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. 221001"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
