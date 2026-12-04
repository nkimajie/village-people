import type { z } from "zod";
import type * as A from "./schemas.app";
import type * as S from "./schemas";

// Every domain type is derived from its Zod schema.

export type CurrencyCode = z.infer<typeof S.CurrencyCode>;
export type MinorUnits = z.infer<typeof S.MinorUnits>;
export type Money = z.infer<typeof S.Money>;
export type IsoDate = z.infer<typeof S.IsoDate>;
export type LocalTime = z.infer<typeof S.LocalTime>;
export type TimePrecision = z.infer<typeof S.TimePrecision>;
export type IanaTz = z.infer<typeof S.IanaTz>;
export type Direction = z.infer<typeof S.Direction>;
export type Channel = z.infer<typeof S.Channel>;
export type Category = z.infer<typeof S.Category>;
export type SourceKind = z.infer<typeof S.SourceKind>;
export type ParserTier = z.infer<typeof S.ParserTier>;
export type SpiritId = z.infer<typeof S.SpiritId>;
export type TriageState = z.infer<typeof S.TriageState>;
export type Locale = z.infer<typeof S.Locale>;
export type Tone = z.infer<typeof S.Tone>;
export type TransactionSource = z.infer<typeof S.TransactionSource>;
export type Transaction = z.infer<typeof S.Transaction>;
export type Account = z.infer<typeof S.Account>;
export type StatementFile = z.infer<typeof S.StatementFile>;
export type ColumnRole = z.infer<typeof S.ColumnRole>;
export type ParsedStatement = z.infer<typeof S.ParsedStatement>;
export type Statement = z.infer<typeof S.Statement>;
export type Alert = z.infer<typeof S.Alert>;
export type SpiritSubject = z.infer<typeof A.SpiritSubject>;
export type SpiritInstance = z.infer<typeof A.SpiritInstance>;
export type Triage = z.infer<typeof A.Triage>;
export type BanishKind = z.infer<typeof A.BanishKind>;
export type BanishAction = z.infer<typeof A.BanishAction>;
export type Pledge = z.infer<typeof A.Pledge>;
export type Confirmation = z.infer<typeof A.Confirmation>;
export type FamilyDutyPair = z.infer<typeof A.FamilyDutyPair>;
export type Goal = z.infer<typeof A.Goal>;
export type Profile = z.infer<typeof A.Profile>;
export type ChatThread = z.infer<typeof A.ChatThread>;
export type ChatMessage = z.infer<typeof A.ChatMessage>;
export type Settings = z.infer<typeof A.Settings>;
export type ParserRecipe = z.infer<typeof A.ParserRecipe>;
export type FxRateRecord = z.infer<typeof A.FxRateRecord>;
export type TaleBook = z.infer<typeof A.TaleBook>;

export type LocaleId = Locale;

/** Static definition of a spirit (code plus message keys). One per SpiritId, in src/spirits/registry.ts. */
export interface SpiritDef {
  id: SpiritId;
  nameKey: `spirits.${SpiritId}.name`;
  lineKey: `spirits.${SpiritId}.line`;
  descriptionKey: `spirits.${SpiritId}.description`;
  /** ICU slot names the line expects, e.g. ["fx_loss"]. */
  slots: readonly string[];
  /** Attribution order (Part 2 §6.3): lower claims first. */
  attributionPriority: number;
  /** False for odds-whisperer and bunk-shaker. */
  roastAllowed: boolean;
  banishActions: readonly BanishKind[];
  auraToken: string;
}
export type SpiritHistoryRow = z.infer<typeof A.SpiritHistoryRow>;
export type CashLog = z.infer<typeof A.CashLog>;
export type SpendCap = z.infer<typeof A.SpendCap>;
