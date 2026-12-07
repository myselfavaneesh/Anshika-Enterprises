import { usePartyLedgerController } from '../controllers/usePartyLedgerController';
import { PartyLedgerView } from '../views/parties/PartyLedgerView';

export default function PartyLedger() {
  const controller = usePartyLedgerController();
  return <PartyLedgerView ctrl={controller} />;
}
