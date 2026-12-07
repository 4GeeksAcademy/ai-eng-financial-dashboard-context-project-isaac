/**
 * Query-parameter types for the Financial Metrics API.
 *
 * Source of truth: `parameters` of each operation in
 * `GET http://localhost:8000/openapi.json` and `backend/app/routes.py`.
 * Interfaces describe the CURRENT API contract. Interface rules are kept in
 * separate types (`AlertThresholdUiRule`) so the two are never mixed.
 */

import type {
  BusinessType,
  Category,
  GroupBy,
  IsoDate,
  OperationType,
} from "./api-types";

/**
 * Optional inclusive date range shared by every endpoint that filters by date.
 *
 * OpenAPI: query parameters `start_date` and `end_date`, both
 * `anyOf: [{type: string, format: date}, {type: null}]`, `required: false`.
 * Backed by `filter_movements_by_date` in `backend/app/routes.py`.
 *
 * Behavior verified against the live API:
 * - Each bound can be sent alone (`start_date` = "from", `end_date` = "until").
 * - Both bounds are inclusive; `start_date` equal to `end_date` selects that day.
 * - `start_date` later than `end_date` is not rejected and returns an empty result.
 * - A value that is not `YYYY-MM-DD` is rejected with HTTP 422.
 */
export interface DateRangeFilter {
  /** Inclusive lower bound, `YYYY-MM-DD`. Omit to leave the range open at the start. */
  start_date?: IsoDate;
  /** Inclusive upper bound, `YYYY-MM-DD`. Omit to leave the range open at the end. */
  end_date?: IsoDate;
}

/**
 * Query parameters of `GET /api/metrics/alerts`.
 *
 * OpenAPI operation: `/api/metrics/alerts` (`get_metrics_alerts`); all
 * parameters are optional. Response: `AlertsResponse`.
 * Changing `start_date`, `end_date` or `business_type` changes the baseline,
 * because the baseline is computed from the filtered periods only.
 */
export interface AlertsParams extends DateRangeFilter {
  /**
   * Minimum relative increase over the baseline for a period to be reported,
   * as a ratio (`0.3` = 30 %). A period is reported when
   * `increase_ratio > threshold` (strict comparison).
   *
   * OpenAPI: `schema {type: number, minimum: 0, default: 0.3}`.
   * API CONTRACT: accepts any number from 0 upward with NO maximum. Negative
   * values, `abc` and `nan` return HTTP 422; very large values and `inf` return
   * `[]`. The input range enforced by the interface is a separate rule; see
   * {@link AlertThresholdUiRule}.
   */
  threshold?: number;
  /** Granularity of the periods that are compared. OpenAPI default: `"month"`. */
  group_by?: GroupBy;
  /** Restricts the movements to one segment. OpenAPI enum `["B2B", "B2C"]`; omit for both. */
  business_type?: BusinessType;
}

/**
 * Query parameters of `GET /api/metrics/categories/top`.
 *
 * OpenAPI operation: `/api/metrics/categories/top` (`get_top_categories`); all
 * parameters are optional. Response: `TopCategoriesResponse`.
 * The endpoint does not accept `category`; unknown parameters are ignored silently.
 */
export interface TopCategoriesParams extends DateRangeFilter {
  /** Direction to total. OpenAPI enum `["income", "outcome"]`, default `"outcome"`. */
  operation_type?: OperationType;
  /** Maximum number of categories returned. OpenAPI: `{type: integer, minimum: 1, maximum: 20, default: 5}`; out-of-range values return HTTP 422. */
  limit?: number;
  /** Restricts the movements to one segment. OpenAPI enum `["B2B", "B2C"]`; omit for both. */
  business_type?: BusinessType;
}

/**
 * Query parameters of `GET /api/metrics/summary`, the endpoint the B2B vs B2C
 * comparison relies on (one call per `business_type`).
 *
 * OpenAPI operation: `/api/metrics/summary` (`get_metrics_summary`); all
 * parameters are optional. Response: `SummaryResponse`.
 */
export interface SummaryParams extends DateRangeFilter {
  /** Granularity of the rows returned. OpenAPI default: `"month"`. */
  group_by?: GroupBy;
  /** Keeps only one category. OpenAPI enum `["suppliers", "sales", "operational", "administrative", "others"]`. */
  category?: Category;
  /** Keeps only one direction. OpenAPI enum `["income", "outcome"]`. */
  operation_type?: OperationType;
  /** Restricts the movements to one segment. OpenAPI enum `["B2B", "B2C"]`; omit for both. */
  business_type?: BusinessType;
}

/**
 * Interface rule (from the project brief, NOT enforced by the API): the alert
 * threshold input is a numeric ratio from 0.01 to 1.0 with default 0.3,
 * sent to the API as-is, with no percentage conversion.
 *
 * The API contract is broader (`minimum: 0`, no maximum; see
 * {@link AlertsParams.threshold}). The input step belongs to the component
 * specification and is intentionally not defined here.
 */
export interface AlertThresholdUiRule {
  /** Smallest value the input accepts. */
  readonly min: 0.01;
  /** Largest value the input accepts. */
  readonly max: 1;
  /** Initial value of the input; equals the API default. */
  readonly default: 0.3;
  /** The value is a ratio (`0.3` = 30 %), the same unit the API uses. */
  readonly unit: "ratio";
}
