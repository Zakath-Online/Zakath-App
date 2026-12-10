import type { Issue, IssueCode } from '@zakath-online/engine';

/**
 * Plain-language explanations of engine issue codes, for display. The record is
 * exhaustive, so a new engine code fails the type check until it has a message here.
 */
const MESSAGES: Record<IssueCode, string> = {
  INVALID_INPUT: 'One of the values entered could not be used. Please check your entries.',
  METHODOLOGY_NOT_SELECTED:
    'No reviewed calculation methodology is available yet, so a Zakat amount cannot be calculated.',
  METHODOLOGY_INVALID:
    'The selected methodology is incomplete, so a Zakat amount cannot be calculated.',
  METHODOLOGY_DEPRECATED:
    'The selected methodology has been withdrawn. Please choose a current one.',
  METHODOLOGY_NOT_APPROVED:
    'The selected methodology has not completed scholarly review. Results are for testing only.',
  CATEGORY_TREATMENT_UNRESOLVED:
    'How one of your asset or liability types is treated is still awaiting scholarly review.',
  NISAB_UNRESOLVED: 'The nisab basis for this methodology is still awaiting scholarly review.',
  HAWL_UNRESOLVED:
    'How the Zakat year (hawl) is counted for this methodology is still awaiting scholarly review.',
  HAWL_NOT_DECLARED: 'A calculation will need to know whether a full Zakat year (hawl) has passed.',
  EXCHANGE_RATE_MISSING: 'An exchange rate is missing for one of your entries.',
  VALUATION_STALE: 'Some price or exchange-rate data is too old to use.',
  METAL_PRICE_MISSING:
    'Current gold or silver prices are needed to value metal and to work out the nisab threshold.',
  SECURITY_PRICE_MISSING: 'A current price is missing for one of your shares or funds.',
  CURRENCY_MINOR_UNITS_UNKNOWN: 'This currency is not supported yet.',
};

export function describeIssue(issue: Issue): string {
  return MESSAGES[issue.code];
}
