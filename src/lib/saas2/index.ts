/**
 * AI HOTEL OS — SAAS 2.0 DOMAIN ENGINE EXPORTS & HELPERS
 */

export * from "./tenant-factory.server";
export * from "./hotel-templates.server";
export * from "./setup-copilot.server";
export * from "./configuration-control.server";
export * from "./entitlement-and-metering.server";
export * from "./payment-and-bank-fraud.server";
export * from "./plugin-installer-v2.server";
export * from "./migration-factory.server";
export * from "./customer-reliability.server";
export * from "./offboarding-and-portability.server";
export * from "./reseller-and-enterprise.server";
export * from "./synthetic-horizon-grand";

import { tenantFactory } from "./tenant-factory.server";
import { setupCopilot } from "./setup-copilot.server";
import { configurationControl } from "./configuration-control.server";
import { entitlementAndMetering } from "./entitlement-and-metering.server";
import { paymentAndBankFraud } from "./payment-and-bank-fraud.server";
import { pluginInstallerV2 } from "./plugin-installer-v2.server";
import { migrationFactory } from "./migration-factory.server";
import { customerReliability } from "./customer-reliability.server";
import { offboardingAndPortability } from "./offboarding-and-portability.server";
import { resellerAndEnterprise } from "./reseller-and-enterprise.server";

export function resetAllSaaS2Services(): void {
  tenantFactory.reset();
  setupCopilot.reset();
  configurationControl.reset();
  entitlementAndMetering.reset();
  paymentAndBankFraud.reset();
  pluginInstallerV2.reset();
  migrationFactory.reset();
  customerReliability.reset();
  offboardingAndPortability.reset();
  resellerAndEnterprise.reset();
}
