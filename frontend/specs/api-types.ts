/**
 * Response types for the Financial Metrics API (FastAPI, OpenAPI 3.x).
 *
 * Source of truth: `GET http://localhost:8000/openapi.json` (info.version 0.1.0)
 * and `backend/app/routes.py`. Every type below names the OpenAPI schema that
 * backs it under `components.schemas`. These types describe the CURRENT API
 * contract only; interface rules live in `param-types.ts`.
 *
 * Dates in this file are evaluated against the mock data generated on
 * 2026-12-07; the data range shifts with `date.today()` on the backend.
 */

/**
 * Calendar date serialized as `YYYY-MM-DD` (OpenAPI `type: string, format: date`).
 * The template literal only checks the shape; it does not validate real dates.
 */
export type IsoDate = `${number}-${number}-${number}`;

/**
 * Direction of a movement.
 * OpenAPI enum `["income", "outcome"]` (`FinancialMovement.operation_type`).
 */
export type OperationType = "income" | "outcome";

/**
 * Movement category.
 * OpenAPI enum `["suppliers", "sales", "operational", "administrative", "others"]`.
 * In the current data `sales` only appears in income; `suppliers`,
 * `operational` and `administrative` only appear in outcome; `others` appears in both.
 */
export type Category =
  | "suppliers"
  | "sales"
  | "operational"
  | "administrative"
  | "others";

/**
 * Customer segment.
 * OpenAPI enum `["B2B", "B2C"]` (`FinancialMovement.business_type`).
 */
export type BusinessType = "B2B" | "B2C";

/**
 * Aggregation granularity accepted by `/api/metrics/summary` and `/api/metrics/alerts`.
 * OpenAPI enum `["day", "week", "month"]`, default `"month"`.
 */
export type GroupBy = "day" | "week" | "month";

/**
 * Period key returned in `period` fields. Its format depends on `group_by`:
 * - `day`:   `YYYY-MM-DD` (e.g. `"2025-12-02"`)
 * - `week`:  ISO year and week, `YYYY-Www` (e.g. `"2025-W49"`)
 * - `month`: `YYYY-MM` (e.g. `"2025-12"`)
 *
 * The OpenAPI schema only declares `type: string`; the formats come from
 * `summarize_movements` in `backend/app/routes.py`.
 */
export type PeriodKey = string;

/**
 * Response of `GET /api/metrics/facets`.
 *
 * OpenAPI schema: `#/components/schemas/MetricsFacets`
 * (all five properties are `required`). The endpoint takes no parameters and
 * is global: it is not affected by any date or business filter.
 *
 * @example
 * {"operation_types":["income","outcome"],"business_types":["B2B","B2C"],
 *  "categories":["administrative","operational","others","sales","suppliers"],
 *  "min_date":"2025-12-02","max_date":"2026-11-27"}
 */
export interface FacetsResponse {
  /** Operation types present in the data, sorted alphabetically. OpenAPI: `MetricsFacets.operation_types`. */
  operation_types: OperationType[];
  /** Business types present in the data, sorted alphabetically. OpenAPI: `MetricsFacets.business_types`. */
  business_types: BusinessType[];
  /** Categories present in the data, sorted alphabetically. OpenAPI: `MetricsFacets.categories`. */
  categories: Category[];
  /** Earliest `create_date` of all movements, `YYYY-MM-DD`. OpenAPI: `MetricsFacets.min_date`. Lower bound for a date picker. */
  min_date: IsoDate;
  /** Latest `create_date` of all movements, `YYYY-MM-DD`. OpenAPI: `MetricsFacets.max_date`. Upper bound for a date picker. */
  max_date: IsoDate;
}

/**
 * One aggregated period returned by `GET /api/metrics/summary`.
 *
 * OpenAPI schema: `#/components/schemas/MetricsSummaryItem`
 * (all four properties are `required`). Rows are sorted by `period` ascending.
 * The B2B vs B2C comparison relies on calling this endpoint once per
 * `business_type`; the API does not return percentages or shares by group.
 *
 * @example
 * {"period":"2025-12","income":68361.45,"outcome":103378.98,"net":-35017.53}
 */
export interface SummaryEntry {
  /** Period key whose format depends on `group_by`; see {@link PeriodKey}. OpenAPI: `MetricsSummaryItem.period`. */
  period: PeriodKey;
  /** Sum of `income` amounts in the period, rounded to 2 decimals. OpenAPI: `MetricsSummaryItem.income`. */
  income: number;
  /** Sum of `outcome` amounts in the period, rounded to 2 decimals. OpenAPI: `MetricsSummaryItem.outcome`. */
  outcome: number;
  /** `income - outcome`, rounded to 2 decimals; negative when the period lost money. OpenAPI: `MetricsSummaryItem.net`. */
  net: number;
}

/**
 * Response of `GET /api/metrics/summary`.
 *
 * OpenAPI: `type: array, items: #/components/schemas/MetricsSummaryItem`
 * (response title `Response Get Metrics Summary Api Metrics Summary Get`).
 * Periods without movements are omitted, so the array can be empty.
 */
export type SummaryResponse = SummaryEntry[];

/**
 * One category total returned by `GET /api/metrics/categories/top`.
 *
 * OpenAPI schema: `#/components/schemas/TopCategoryItem`
 * (all three properties are `required`).
 *
 * @example
 * {"category":"others","operation_type":"outcome","total_amount":224428.44}
 */
export interface CategoryEntry {
  /** Category being totaled. OpenAPI: `TopCategoryItem.category`. */
  category: Category;
  /** Echoes the `operation_type` requested (default `"outcome"`). OpenAPI: `TopCategoryItem.operation_type`. */
  operation_type: OperationType;
  /** Sum of the amounts of that category, rounded to 2 decimals. OpenAPI: `TopCategoryItem.total_amount`. */
  total_amount: number;
}

/**
 * Response of `GET /api/metrics/categories/top`.
 *
 * OpenAPI: `type: array, items: #/components/schemas/TopCategoryItem`
 * (response title `Response Get Top Categories Api Metrics Categories Top Get`).
 * Sorted by `total_amount` descending. Only categories with data for the
 * requested filters appear, so the array can be shorter than `limit`.
 */
export type TopCategoriesResponse = CategoryEntry[];

/**
 * One anomaly returned by `GET /api/metrics/alerts`.
 *
 * OpenAPI schema: `#/components/schemas/MetricsAlert`
 * (all four properties are `required`). An entry is a PERIOD whose outcome
 * exceeds the baseline by more than `threshold`; it is not a single movement.
 * The first period of the filtered set is never reported.
 *
 * @example
 * {"period":"2026-03","outcome_total":88076.9,"baseline_average":59977.58,"increase_ratio":0.4685}
 */
export interface AlertEntry {
  /** Period key whose format depends on `group_by`; see {@link PeriodKey}. OpenAPI: `MetricsAlert.period`. */
  period: PeriodKey;
  /** Sum of outcome amounts in the flagged period, rounded to 2 decimals. OpenAPI: `MetricsAlert.outcome_total`. */
  outcome_total: number;
  /**
   * Reference average the period is compared against, rounded to 2 decimals.
   * OpenAPI: `MetricsAlert.baseline_average`.
   *
   * CURRENT API BEHAVIOR: the cumulative mean of the outcome of ALL previous
   * periods in the filtered set (`detect_outcome_alerts`, `backend/app/routes.py`),
   * so it changes with `start_date`/`end_date`. It is NOT a mean of the
   * previous three periods; see {@link AlertBaselineUiRule}.
   */
  baseline_average: number;
  /**
   * Relative increase over the baseline, rounded to 4 decimals:
   * `(outcome_total - baseline_average) / baseline_average`.
   * OpenAPI: `MetricsAlert.increase_ratio`. It is a ratio, not a percentage
   * (`0.4685` means +46.85 %), and it is always greater than the requested `threshold`.
   */
  increase_ratio: number;
}

/**
 * Response of `GET /api/metrics/alerts`.
 *
 * OpenAPI: `type: array, items: #/components/schemas/MetricsAlert`
 * (response title `Response Get Metrics Alerts Api Metrics Alerts Get`).
 * Empty array when no period exceeds the threshold.
 */
export type AlertsResponse = AlertEntry[];

/**
 * Interface rule (from the project brief, NOT implemented by the API): the
 * baseline of an alert is the mean of the three previous periods.
 *
 * This differs from the current contract described in
 * {@link AlertEntry.baseline_average}, which is cumulative. The difference is
 * recorded here to be resolved in the component and data specification:
 * either the UI recomputes the baseline from `/api/metrics/summary` or the
 * backend changes. Until then `AlertEntry.baseline_average` keeps the API meaning.
 */
export interface AlertBaselineUiRule {
  /** Number of previous periods the baseline averages. */
  readonly previous_periods: 3;
  /** Statistic applied to those periods' outcome. */
  readonly statistic: "mean";
}
