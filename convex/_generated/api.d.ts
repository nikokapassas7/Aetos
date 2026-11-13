/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as access from "../access.js";
import type * as crons from "../crons.js";
import type * as csv from "../csv.js";
import type * as deliverables from "../deliverables.js";
import type * as demo from "../demo.js";
import type * as demoSeed from "../demoSeed.js";
import type * as evidence from "../evidence.js";
import type * as firms from "../firms.js";
import type * as health from "../health.js";
import type * as http from "../http.js";
import type * as lookupKeyValues from "../lookupKeyValues.js";
import type * as lookupSeed from "../lookupSeed.js";
import type * as preparation from "../preparation.js";
import type * as projectChanges from "../projectChanges.js";
import type * as projectDelivery from "../projectDelivery.js";
import type * as projectDetails from "../projectDetails.js";
import type * as projectImpact from "../projectImpact.js";
import type * as projectImport from "../projectImport.js";
import type * as projectLookup from "../projectLookup.js";
import type * as projectMilestones from "../projectMilestones.js";
import type * as projectRegister from "../projectRegister.js";
import type * as projectReview from "../projectReview.js";
import type * as projectSpecifications from "../projectSpecifications.js";
import type * as projectTransmittals from "../projectTransmittals.js";
import type * as segments from "../segments.js";
import type * as siteReconciliation from "../siteReconciliation.js";
import type * as suggestions from "../suggestions.js";
import type * as values from "../values.js";
import type * as workspace from "../workspace.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  access: typeof access;
  crons: typeof crons;
  csv: typeof csv;
  deliverables: typeof deliverables;
  demo: typeof demo;
  demoSeed: typeof demoSeed;
  evidence: typeof evidence;
  firms: typeof firms;
  health: typeof health;
  http: typeof http;
  lookupKeyValues: typeof lookupKeyValues;
  lookupSeed: typeof lookupSeed;
  preparation: typeof preparation;
  projectChanges: typeof projectChanges;
  projectDelivery: typeof projectDelivery;
  projectDetails: typeof projectDetails;
  projectImpact: typeof projectImpact;
  projectImport: typeof projectImport;
  projectLookup: typeof projectLookup;
  projectMilestones: typeof projectMilestones;
  projectRegister: typeof projectRegister;
  projectReview: typeof projectReview;
  projectSpecifications: typeof projectSpecifications;
  projectTransmittals: typeof projectTransmittals;
  segments: typeof segments;
  siteReconciliation: typeof siteReconciliation;
  suggestions: typeof suggestions;
  values: typeof values;
  workspace: typeof workspace;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
