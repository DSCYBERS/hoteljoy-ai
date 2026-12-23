// AI HOTEL OS - PHASE 5
// Multi-Property SaaS, Direct Booking Commerce & Loyalty Command Center
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  getSaasDashboardData,
  createBrandFn,
  registerCustomDomainFn,
  verifyCustomDomainFn,
  publishWebsiteConfigFn,
  createBookingQuoteFn,
  confirmDirectBookingFn,
  createPromotionCouponFn,
  createCorporateAccountFn,
  createMarketingCampaignFn,
  approveMarketingCampaignFn,
  executeMarketingCampaignFn,
  generateGrowthPlanFn,
  reviewGrowthRecommendationFn,
  installIntegrationAppFn,
  registerWebhookFn,
} from "@/lib/saas-commerce.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Globe,
  Building,
  ShieldCheck,
  Award,
  Briefcase,
  Megaphone,
  TrendingUp,
  Puzzle,
  CheckCircle2,
  AlertCircle,
  Copy,
  Sparkles,
  ArrowRight,
  Percent,
  Layers,
  Users,
  Key,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/saas")({
  head: () => ({
    meta: [
      { title: "Enterprise SaaS & Global Commerce — AI Hotel OS" },
      { name: "description", content: "Multi-property management, direct booking engine, loyalty & rewards, corporate portal, and DPDP 2025 consent." },
    ],
  }),
  component: SaasCommerceDashboard,
});

export default function SaasCommerceDashboard() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("portfolio");

  // Server functions
  const getDataFn = useServerFn(getSaasDashboardData);
  const verifyDomainFn = useServerFn(verifyCustomDomainFn);
  const publishSiteFn = useServerFn(publishWebsiteConfigFn);
  const createQuoteFn = useServerFn(createBookingQuoteFn);
  const confirmBookingFn = useServerFn(confirmDirectBookingFn);
  const createCouponFn = useServerFn(createPromotionCouponFn);
  const approveCampaignFn = useServerFn(approveMarketingCampaignFn);
  const executeCampaignFn = useServerFn(executeMarketingCampaignFn);
  const generateGrowthFn = useServerFn(generateGrowthPlanFn);
  const reviewRecFn = useServerFn(reviewGrowthRecommendationFn);
  const installAppFn = useServerFn(installIntegrationAppFn);

  const { data, isLoading } = useQuery({
    queryKey: ["saasDashboardData"],
    queryFn: () => getDataFn(),
  });

  // Direct Booking Simulator States
  const [simQuote, setSimQuote] = useState<any>(null);
  const [couponInput, setCouponInput] = useState("");
  const [corpCodeInput, setCorpCodeInput] = useState("");
  const [travelerEmail, setTravelerEmail] = useState("john@acme.com");
  const [optInMarketing, setOptInMarketing] = useState(true);

  if (isLoading || !data) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
          <p className="text-sm text-slate-500 font-medium">Loading Multi-Property SaaS & Direct Commerce Hub...</p>
        </div>
      </div>
    );
  }

  const {
    activeOrg,
    brands,
    subscription,
    domains,
    websiteConfig,
    loyaltyProgram,
    loyaltyLiability,
    coupons,
    corporateAccounts,
    travelAgencies,
    campaigns,
    growthRecs,
    availableApps,
    webhooks,
    analytics,
  } = data;

  const handleSimulateQuote = async () => {
    try {
      const res = await createQuoteFn({
        data: {
          organizationId: activeOrg.id,
          propertyId: "prop_horizon_bay",
          roomCategoryId: "cat_deluxe_ocean",
          checkInDate: "2026-12-01",
          checkOutDate: "2026-12-04",
          couponCode: couponInput || undefined,
          corporateCode: corpCodeInput || undefined,
          travelerEmail: travelerEmail || undefined,
        },
      });
      if (res.quote) {
        setSimQuote(res.quote);
        toast.success(`Guaranteed 15-min direct quote generated: $${(res.quote.total_amount / 100).toFixed(2)}`);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to create quote");
    }
  };

  const handleConfirmDirectBooking = async () => {
    if (!simQuote) return;
    try {
      const res = await confirmBookingFn({
        data: {
          quoteId: simQuote.id,
          guestDetails: {
            firstName: "Alexander",
            lastName: "Wright",
            email: travelerEmail || "alex.wright@example.com",
            phone: "+1-555-0199",
          },
          paymentToken: "tok_simulated_card_success",
          marketingOptIn: optInMarketing,
          pointsToRedeem: 0,
          idempotencyKey: `sim_${Date.now()}`,
        },
      });
      if (res.success) {
        toast.success(`Direct Booking Confirmed! CRS Reservation: ${res.reservationId}`);
        setSimQuote(null);
        queryClient.invalidateQueries({ queryKey: ["saasDashboardData"] });
      } else {
        toast.error(res.error || "Confirmation failed");
      }
    } catch (e: any) {
      toast.error(e.message || "Confirmation failed");
    }
  };

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Top Banner Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Enterprise SaaS & Global Commerce
            </h1>
            <Badge variant="outline" className="border-teal-500 bg-teal-50 text-teal-700 font-semibold dark:bg-teal-950/40 dark:text-teal-300">
              Phase 5 Active
            </Badge>
            <Badge variant="outline" className="border-amber-500 bg-amber-50 text-amber-700 font-medium dark:bg-amber-950/40 dark:text-amber-300">
              {subscription?.tier} Plan
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organization: <span className="font-semibold text-slate-700 dark:text-slate-200">{activeOrg.name}</span> · {analytics.total_properties} Properties · DPDP 2025 Verified
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-emerald-50 px-3 py-1.5 border border-emerald-200 text-right dark:bg-emerald-950/30 dark:border-emerald-800">
            <div className="text-xs text-emerald-600 font-medium dark:text-emerald-400">Direct Channel Savings</div>
            <div className="text-base font-bold text-emerald-700 dark:text-emerald-300">
              ${(analytics.direct_channel_commission_savings / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="rounded-lg bg-indigo-50 px-3 py-1.5 border border-indigo-200 text-right dark:bg-indigo-950/30 dark:border-indigo-800">
            <div className="text-xs text-indigo-600 font-medium dark:text-indigo-400">Direct Share Mix</div>
            <div className="text-base font-bold text-indigo-700 dark:text-indigo-300">
              {analytics.overall_direct_share_percentage}%
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-7 w-full h-auto p-1 bg-slate-100 dark:bg-slate-800/60 rounded-xl">
          <TabsTrigger value="portfolio" className="py-2 text-xs font-semibold gap-1.5">
            <Building className="h-3.5 w-3.5" /> Portfolio
          </TabsTrigger>
          <TabsTrigger value="domains" className="py-2 text-xs font-semibold gap-1.5">
            <Globe className="h-3.5 w-3.5" /> Domains & Sites
          </TabsTrigger>
          <TabsTrigger value="direct-booking" className="py-2 text-xs font-semibold gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Direct Booking
          </TabsTrigger>
          <TabsTrigger value="crm-loyalty" className="py-2 text-xs font-semibold gap-1.5">
            <Award className="h-3.5 w-3.5" /> Loyalty & CRM
          </TabsTrigger>
          <TabsTrigger value="b2b" className="py-2 text-xs font-semibold gap-1.5">
            <Briefcase className="h-3.5 w-3.5" /> B2B & Corporate
          </TabsTrigger>
          <TabsTrigger value="campaigns" className="py-2 text-xs font-semibold gap-1.5">
            <Megaphone className="h-3.5 w-3.5" /> Marketing & DPDP
          </TabsTrigger>
          <TabsTrigger value="growth" className="py-2 text-xs font-semibold gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" /> AI Growth & Apps
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Portfolio & Subscription */}
        <TabsContent value="portfolio" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">Subscription Entitlement</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{subscription?.tier}</div>
                <div className="text-xs text-slate-500 mt-1">Status: <span className="text-emerald-600 font-semibold">{subscription?.status}</span></div>
                <div className="text-xs text-slate-400 mt-2">Active properties: {subscription?.active_properties_count} / {subscription?.tier === 'ENTERPRISE' ? 'Unlimited' : '10 max'}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">Portfolio Gross Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  ${(analytics.total_gross_revenue / 100).toLocaleString()}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Direct: ${(analytics.total_direct_revenue / 100).toLocaleString()} · OTA: ${(analytics.total_ota_revenue / 100).toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">Total Brands in Group</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{brands.length} Brands</div>
                <div className="text-xs text-slate-500 mt-1">White-label themes & brand isolation active</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Property Performance & Channel Disparity Matrix</CardTitle>
              <CardDescription>Real-time channel distribution, OTA commissions paid, and direct savings by property</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100 rounded-lg border dark:divide-slate-800 dark:border-slate-800">
                {analytics.properties.map((p) => (
                  <div key={p.property_id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{p.property_name}</div>
                      <div className="text-xs text-slate-500">ID: {p.property_id}</div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="text-xs text-slate-400">Total Revenue</div>
                        <div className="font-semibold">${(p.total_revenue / 100).toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Direct Share</div>
                        <div className="font-semibold text-teal-600">{p.direct_share_percentage}%</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">OTA Commission</div>
                        <div className="font-semibold text-rose-600">${(p.ota_commission_paid / 100).toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Direct Savings</div>
                        <div className="font-semibold text-emerald-600">${(p.direct_savings / 100).toLocaleString()}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Custom Domains & White Label */}
        <TabsContent value="domains" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Globe className="h-4 w-4 text-teal-600" /> Custom Domain Verification Desk
                </CardTitle>
                <CardDescription>Verified DNS TXT tokens prevent subdomain takeover</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {domains.map((d) => (
                  <div key={d.id} className="rounded-lg border p-3 space-y-2 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{d.domain}</div>
                      <Badge variant={d.is_verified ? "outline" : "secondary"} className={d.is_verified ? "border-emerald-500 text-emerald-600" : ""}>
                        {d.is_verified ? "Verified & Active" : "Pending TXT"}
                      </Badge>
                    </div>
                    <div className="text-xs text-slate-500 font-mono bg-slate-50 dark:bg-slate-900 p-2 rounded break-all">
                      TXT Challenge: {d.verification_token}
                    </div>
                    {!d.is_verified && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await verifyDomainFn({ data: { domainId: d.id } });
                          toast.success("Domain verified successfully!");
                          queryClient.invalidateQueries({ queryKey: ["saasDashboardData"] });
                        }}
                      >
                        Verify TXT Record
                      </Button>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500" /> White-Label Website CMS
                </CardTitle>
                <CardDescription>Manage brand headers, tokens & live publishing status</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {websiteConfig ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Status</span>
                      <Badge>{websiteConfig.status}</Badge>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Headline</div>
                      <div className="font-semibold text-sm">{websiteConfig.hero_headline}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Subheadline</div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">{websiteConfig.hero_subheadline}</div>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <Button
                        size="sm"
                        className="bg-teal-600 hover:bg-teal-700 text-white"
                        onClick={async () => {
                          await publishSiteFn({ data: { configId: websiteConfig.id } });
                          toast.success("Website configuration published live!");
                          queryClient.invalidateQueries({ queryKey: ["saasDashboardData"] });
                        }}
                      >
                        Publish Live
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No active website config found.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 3: Direct Booking Engine Simulator */}
        <TabsContent value="direct-booking" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-teal-600" /> Central Direct Booking Engine Simulator
              </CardTitle>
              <CardDescription>
                Simulates real guest quote generation (15-min TTL), coupon validation, corporate negotiated rates, and canonical CRS confirmation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Property</label>
                  <Input value="Horizon Bay Resort & Spa" disabled className="text-xs" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Dates</label>
                  <Input value="2026-12-01 to 2026-12-04 (3 Nights)" disabled className="text-xs" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Coupon Code</label>
                  <Input
                    placeholder="e.g. WELCOME2026"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Corporate Code</label>
                  <Input
                    placeholder="e.g. ACME-CORP"
                    value={corpCodeInput}
                    onChange={(e) => setCorpCodeInput(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Button size="sm" onClick={handleSimulateQuote} className="bg-teal-600 hover:bg-teal-700 text-white">
                  Generate Guaranteed Quote
                </Button>
              </div>

              {simQuote && (
                <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-3 dark:border-teal-900 dark:bg-teal-950/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        Guaranteed Direct Quote: {simQuote.id}
                      </div>
                      <div className="text-xs text-slate-500">
                        Expires at: {new Date(simQuote.expires_at).toLocaleTimeString()} (15-min TTL)
                      </div>
                    </div>
                    <Badge variant="outline" className="border-teal-600 text-teal-700">
                      Status: {simQuote.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-white dark:bg-slate-900 p-3 rounded-lg border">
                    <div>
                      <div className="text-xs text-slate-400">Base Price</div>
                      <div className="font-semibold">${(simQuote.base_price / 100).toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Discount</div>
                      <div className="font-semibold text-emerald-600">-${(simQuote.discount_amount / 100).toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Taxes & Fees</div>
                      <div className="font-semibold">${(simQuote.tax_amount / 100).toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Final Total</div>
                      <div className="font-bold text-base text-teal-600">${(simQuote.total_amount / 100).toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2">
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={optInMarketing}
                        onChange={(e) => setOptInMarketing(e.target.checked)}
                        className="rounded border-slate-300 text-teal-600"
                      />
                      DPDP Consent: Opt-in to direct hotel communications & rewards updates
                    </label>

                    <Button size="sm" onClick={handleConfirmDirectBooking} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                      Confirm Direct Booking
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Loyalty & CRM */}
        <TabsContent value="crm-loyalty" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-500" /> Group Loyalty Program
                </CardTitle>
                <CardDescription>Multi-property points, tiers and audited balance liability</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {loyaltyProgram ? (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Program Name</span>
                      <span className="font-semibold">{loyaltyProgram.program_name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Earning Rate</span>
                      <span>{loyaltyProgram.points_per_dollar_spent} pts / $1 spent</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Redemption Value</span>
                      <span>{loyaltyProgram.cents_per_point_redemption} cent / point</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Total Program Liability</span>
                      <span className="font-bold text-amber-600">
                        ${((loyaltyLiability?.total_monetary_liability || 0) / 100).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No loyalty program configured.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-teal-600" /> DPDP 2025 Privacy & Consent Guardian
                </CardTitle>
                <CardDescription>Explicit consent receipts & automated exclusion of OTA guest data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-3 space-y-1">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">Statutory Consent Safeguard</div>
                  <div className="text-xs text-slate-500">
                    Contact information ingested via OTA Channel Manager (Booking.com/Expedia) is strictly sealed for operational stay delivery only. Unsolicited marketing or automated enrollment into loyalty without explicit opt-in is blocked.
                  </div>
                </div>
                <div className="flex justify-between text-xs pt-1">
                  <span className="text-slate-500">Verified Direct Profiles</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Active</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Instant Unsubscribe Endpoint</span>
                  <span className="font-semibold text-emerald-600">Operational</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 5: Corporate & B2B */}
        <TabsContent value="b2b" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-indigo-600" /> Corporate Accounts & Contract Rates
                </CardTitle>
                <CardDescription>Domain validation & credit limit management</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {corporateAccounts.map((corp) => (
                  <div key={corp.id} className="rounded-lg border p-3 space-y-2 dark:border-slate-800">
                    <div className="flex justify-between items-center">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{corp.company_name}</div>
                      <Badge variant="outline">{corp.code}</Badge>
                    </div>
                    <div className="text-xs text-slate-500">
                      Authorized Domains: {corp.authorized_domains.join(", ")}
                    </div>
                    <div className="flex justify-between text-xs pt-1">
                      <span>Credit Limit: ${(corp.credit_limit / 100).toLocaleString()}</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Outstanding: ${(corp.outstanding_balance / 100).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-600" /> Travel Agency Registry
                </CardTitle>
                <CardDescription>IATA validation & commission tracking</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-xs text-slate-500">
                  Approved agencies book using verified IATA credentials. Standard commission (10%) is automatically recorded in monthly statement ledger.
                </div>
                {travelAgencies.length === 0 ? (
                  <div className="text-xs text-slate-400 italic">No travel agencies registered yet.</div>
                ) : (
                  travelAgencies.map((ta) => (
                    <div key={ta.id} className="rounded-lg border p-3 flex justify-between items-center">
                      <div>
                        <div className="font-semibold text-sm">{ta.agency_name}</div>
                        <div className="text-xs text-slate-500">IATA: {ta.iata_number}</div>
                      </div>
                      <Badge variant="outline" className="border-emerald-500 text-emerald-600">
                        {ta.commission_percentage}% Commission
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 6: Marketing Automation */}
        <TabsContent value="campaigns" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-purple-600" /> DPDP-Compliant Campaign Manager
              </CardTitle>
              <CardDescription>Two-person manager approval rule ensures zero non-consented dispatches</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="divide-y divide-slate-100 rounded-lg border dark:divide-slate-800 dark:border-slate-800">
                {campaigns.length === 0 ? (
                  <div className="p-4 text-xs text-slate-400 italic">No campaigns in flight.</div>
                ) : (
                  campaigns.map((c) => (
                    <div key={c.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm">{c.name}</div>
                        <div className="text-xs text-slate-500">Subject: {c.content_subject}</div>
                        <div className="text-xs text-slate-400 mt-1">Channel: {c.channel} · Created by: {c.created_by}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline">{c.status}</Badge>
                        {c.status === "PENDING_APPROVAL" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              try {
                                await approveCampaignFn({
                                  data: { campaignId: c.id, approverUserId: "General Manager Alex" },
                                });
                                toast.success("Campaign approved by General Manager!");
                                queryClient.invalidateQueries({ queryKey: ["saasDashboardData"] });
                              } catch (e: any) {
                                toast.error(e.message);
                              }
                            }}
                          >
                            Approve
                          </Button>
                        )}
                        {c.status === "APPROVED" && (
                          <Button
                            size="sm"
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                            onClick={async () => {
                              try {
                                const res = await executeCampaignFn({ data: { campaignId: c.id } });
                                toast.success(`Campaign dispatched to ${res.result.sent} opted-in recipients.`);
                                queryClient.invalidateQueries({ queryKey: ["saasDashboardData"] });
                              } catch (e: any) {
                                toast.error(e.message);
                              }
                            }}
                          >
                            Execute Dispatch
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 7: AI Growth & Integrations */}
        <TabsContent value="growth" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600" /> AI Growth & Direct Booking Copilot
                </CardTitle>
                <CardDescription>Evidence-based recommendations to shift OTA share into direct profits</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                  onClick={async () => {
                    await generateGrowthFn({
                      data: {
                        organizationId: activeOrg.id,
                        channelMix: {
                          directRevenue: analytics.total_direct_revenue,
                          otaRevenue: analytics.total_ota_revenue,
                          avgOtaCommissionRate: 0.18,
                          abandonedQuotesCount: 14,
                        },
                      },
                    });
                    toast.success("AI growth plan refreshed with current distribution data.");
                    queryClient.invalidateQueries({ queryKey: ["saasDashboardData"] });
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Analyze Channel Disparity
                </Button>

                {growthRecs.map((rec) => (
                  <div key={rec.id} className="rounded-lg border p-3 space-y-2 dark:border-slate-800">
                    <div className="flex justify-between items-center">
                      <div className="font-semibold text-xs text-slate-800 dark:text-slate-100">{rec.title}</div>
                      <Badge variant="outline">{rec.status}</Badge>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">{rec.rationale}</div>
                    {rec.status === "PENDING_REVIEW" && (
                      <div className="flex gap-2 pt-1">
                        <Button
                          size="sm"
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={async () => {
                            await reviewRecFn({
                              data: { recommendationId: rec.id, decision: "APPROVED", reviewedBy: "Commercial Director" },
                            });
                            toast.success("Recommendation approved!");
                            queryClient.invalidateQueries({ queryKey: ["saasDashboardData"] });
                          }}
                        >
                          Approve Action
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Puzzle className="h-4 w-4 text-indigo-600" /> App Marketplace & Webhooks
                </CardTitle>
                <CardDescription>HMAC-SHA256 signed outbound webhooks & scoped API keys</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">Verified Ecosystem Apps</div>
                {availableApps.map((app) => (
                  <div key={app.id} className="rounded-lg border p-3 flex justify-between items-center">
                    <div>
                      <div className="font-semibold text-xs">{app.name}</div>
                      <div className="text-xs text-slate-500">{app.description}</div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-7"
                      onClick={async () => {
                        await installAppFn({
                          data: {
                            organizationId: activeOrg.id,
                            appId: app.id,
                            grantedScopes: app.required_scopes,
                          },
                        });
                        toast.success(`Installed ${app.name} with scoped API credentials.`);
                      }}
                    >
                      Install
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
