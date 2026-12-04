/** Synthetic bank-shaped alerts for the SMS parsers and the Fake Alert Ghost (Part 2 §9.4 `alerts-mixed.txt`). */

export interface TruthAlert {
  text: string;
  /** Shape family the SMS registry should recognise, or "suspicious" for the two planted fakes. */
  family: "ng-acct-amt" | "ng-txn-credit" | "eu-card" | "suspicious";
  direction: "in" | "out";
  amountMinor: number;
  currency: string;
  date: string;
  suspicious: boolean;
}

const ALERTS: readonly TruthAlert[] = [
  { family: "ng-acct-amt", direction: "in", amountMinor: 5_000_000, currency: "NGN", date: "2026-03-02", suspicious: false, text: "Acct:00****0042\nAmt:NGN50,000.00 CR\nDesc:NIP TRF FROM ADA SPECIMEN\nDate:02-Mar-2026 09:14\nBal:NGN312,450.00\nLantern MFB" },
  { family: "ng-acct-amt", direction: "out", amountMinor: 440_000, currency: "NGN", date: "2026-03-03", suspicious: false, text: "Acct:00****0042\nAmt:NGN4,400.00 DR\nDesc:NETFLIX.COM SUBSCRIPTION\nDate:03-Mar-2026 06:02\nBal:NGN308,050.00\nLantern MFB" },
  { family: "ng-acct-amt", direction: "out", amountMinor: 40_000, currency: "NGN", date: "2026-03-28", suspicious: false, text: "Acct:00****0042\nAmt:NGN400.00 DR\nDesc:SMS ALERT CHARGES\nDate:28-Mar-2026 23:50\nBal:NGN201,610.00\nLantern MFB" },
  { family: "ng-txn-credit", direction: "in", amountMinor: 2_500_000, currency: "NGN", date: "2026-03-05", suspicious: false, text: "Txn: Credit\nAc: 00XXXX0042\nAmt: NGN 25,000.00\nDes: NIP TRF FROM OBI SPECIMEN\nDate: 05/03/2026 14:21\nBal: NGN 333,050.00\nLantern Wallet" },
  { family: "ng-txn-credit", direction: "out", amountMinor: 1_250_000, currency: "NGN", date: "2026-03-09", suspicious: false, text: "Txn: Debit\nAc: 00XXXX0042\nAmt: NGN 12,500.00\nDes: POS PURCHASE CHOWDECK LAGOS\nDate: 09/03/2026 23:41\nBal: NGN 320,550.00\nLantern Wallet" },
  { family: "ng-txn-credit", direction: "out", amountMinor: 50_000, currency: "NGN", date: "2026-03-11", suspicious: false, text: "Txn: Debit\nAc: 00XXXX0042\nAmt: NGN 500.00\nDes: AIRTIME MTN VTU\nDate: 11/03/2026 08:03\nBal: NGN 320,050.00\nLantern Wallet" },
  { family: "eu-card", direction: "out", amountMinor: 2_340, currency: "EUR", date: "2026-03-06", suspicious: false, text: "Moonlight Savings: Compra de 23,40 EUR em GLOVO com o cartão ••0042 a 06-03-2026 00:12. Saldo disponível 1.204,55 EUR." },
  { family: "eu-card", direction: "out", amountMinor: 1_199, currency: "EUR", date: "2026-03-05", suspicious: false, text: "Moonlight Savings: Compra de 11,99 EUR em NETFLIX com o cartão ••0042 a 05-03-2026 07:30. Saldo disponível 1.227,95 EUR." },
  { family: "eu-card", direction: "in", amountMinor: 210_000, currency: "EUR", date: "2026-03-24", suspicious: false, text: "Moonlight Savings: Transferência recebida de 2.100,00 EUR de HOSPITAL SPECIMEN a 24-03-2026 10:00. Saldo disponível 3.012,40 EUR." },
  { family: "suspicious", direction: "in", amountMinor: 15_000_000, currency: "NGN", date: "2026-03-14", suspicious: true, text: "CREDIT ALERT!!! Acct:**0042 Amt:NGN150,000.00 CR Desc:PAYMENT FOR GOODS URGENT release goods now. Confirm at http://lantern-verify.example/pay Bal:NGN 9,999,999.00" },
  { family: "suspicious", direction: "in", amountMinor: 8_000_000, currency: "NGN", date: "2026-03-20", suspicious: true, text: "Dear customer your acct 0042 has been credited with NGN80,000.00 by SPECIMEN BUYER. Kindly release the item immediately. Call +000 0000 0000" },
];

/** The text of `alerts-mixed.txt`: one alert per block, separated by blank lines. */
export function renderAlerts(): { text: string; truth: readonly TruthAlert[] } {
  return { text: `${ALERTS.map((a) => a.text).join("\n\n")}\n`, truth: ALERTS };
}
