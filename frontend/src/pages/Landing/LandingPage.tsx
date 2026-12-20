import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { SafeImage } from '../../components/common/SafeImage';
import { EDITORIAL_IMAGES } from '../../constants/images';

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Collect',
    description:
      'Community collection centres log winter clothing, bedding, dry rations, hygiene kits, daily necessities, and custom supplies by quantity, unit, condition, and expiry date.',
  },
  {
    number: '02',
    title: 'Connect',
    description:
      'Shelters submit time-sensitive supply requirements with urgency levels. Matching batches are allocated directly to real demand so warm layers reach the right destination first.',
  },
  {
    number: '03',
    title: 'Deliver',
    description:
      'Volunteers claim pickup routes with atomic booking protection, transport supplies across the city, and record progress until shelter staff confirm successful receipt.',
  },
];

const PLATFORM_ROLES = [
  {
    roleKey: 'collection_centre',
    label: 'Collection Centres',
    headline: 'Turn overflowing bins into accountable winter stock.',
    description:
      'Register incoming clothing, bedding, food, hygiene, daily essentials, or custom items, track allocated versus remaining stock, and hand off prepared bundles cleanly to volunteers.',
    image: EDITORIAL_IMAGES.collectionCentre,
    imageAlt: 'Organized wooden shelves of folded woollen blankets and winter coats inside a collection centre',
    cta: 'Register a Collection Centre',
    href: '/signup?role=collection_centre',
  },
  {
    roleKey: 'shelter',
    label: 'Shelters',
    headline: 'Request what your residents actually need tonight.',
    description:
      'Submit item counts, sizes, and urgency deadlines directly to local hubs. Monitor incoming volunteer deliveries and confirm receipt once supplies arrive safely.',
    image: EDITORIAL_IMAGES.shelter,
    imageAlt: 'Warm, dignified community shelter room with folded woollen blankets resting on neat wooden beds',
    cta: 'Register a Shelter',
    href: '/signup?role=shelter',
  },
  {
    roleKey: 'volunteer',
    label: 'Volunteers',
    headline: 'Bridge the final mile with clarity and dignity.',
    description:
      'Browse open pickup routes by urgency and distance, claim an assignment without duplicate bookings, and follow a clear five-stage delivery timeline from gate to shelter.',
    image: EDITORIAL_IMAGES.volunteers,
    imageAlt: 'Two volunteers tying canvas straps around neatly folded bundles of winter jackets and blankets',
    cta: 'Become a Volunteer',
    href: '/signup?role=volunteer',
  },
];

const PLATFORM_COVERAGE = [
  { label: 'Donation categories', value: '6 + Custom', note: 'Clothing, bedding, food, hygiene, daily & custom items' },
  { label: 'Unit tracking', value: 'Flexible', note: 'Pieces, pairs, kits, packets, kg, litres & boxes' },
  { label: 'Delivery stages', value: '5 Stages', note: 'Tracked from pickup claim to shelter receipt' },
  { label: 'Partner roles', value: '3 Workspaces', note: 'Collection centres, shelters & volunteers' },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#292D29]">
      <PublicNavbar />

      <main>
        {/* Hero Section */}
        <section className="relative min-h-[600px] w-full overflow-hidden bg-[#263D32] lg:min-h-[680px]">
          <SafeImage
            src={EDITORIAL_IMAGES.hero}
            alt="Volunteers folding thick woollen blankets and winter jackets on a sunlit wooden table"
            fallbackTitle="Blanket Run — Winter Donation Coordination"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#192820]/90 via-[#192820]/58 to-[#192820]/25"
            aria-hidden="true"
          />
          <div className="relative mx-auto flex min-h-[600px] max-w-7xl flex-col justify-end px-4 pb-16 pt-28 sm:px-6 lg:min-h-[680px] lg:px-8 lg:pb-24">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <p className="text-xs font-medium tracking-wide text-[#D99A61]">
                Every donation deserves a destination
              </p>
              <h1
                className="mt-4 font-editorial text-[#FCFBF7]"
                style={{
                  fontSize: 'clamp(2.4rem, 4.6vw, 4rem)',
                  lineHeight: 1.08,
                  letterSpacing: '-0.02em',
                }}
              >
                A little warmth can change someone&apos;s winter.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#FCFBF7]/88 sm:text-lg">
                Connecting donated essentials with the communities that need them most.
                One blanket, one delivery, one warmer winter at a time.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/signup"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-sm bg-[#D99A61] px-6 py-2.5 text-sm font-semibold text-[#292D29] transition-colors hover:bg-[#C6864C] whitespace-nowrap"
                >
                  <span>Join the movement</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-[46px] items-center rounded-sm border border-[#FCFBF7]/45 bg-[#192820]/35 px-6 py-2.5 text-sm font-medium text-[#FCFBF7] transition-colors hover:bg-[#FCFBF7]/15 whitespace-nowrap"
                >
                  Discover how it works
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Mission Section */}
        <section id="about" className="border-b border-[#E7E5DF] bg-[#FCFBF7] py-20 lg:py-28">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-medium text-[#718B73]">The coordination gap</p>
              <h2 className="mt-3 font-editorial text-3xl leading-tight text-[#263D32] sm:text-4xl">
                Generosity rarely fails in supply. It fails in logistics.
              </h2>
              <p className="mt-6 text-base leading-relaxed text-[#4D524C]">
                Every winter, neighbours donate thousands of clean woollen blankets and
                insulated coats. Yet without shared visibility, some collection centres
                run out of shelf space while nearby shelters spend freezing nights
                short of bedding.
              </p>
              <p className="mt-4 text-base leading-relaxed text-[#4D524C]">
                Blanket Run replaces ad-hoc spreadsheets and repeated phone calls with
                one calm coordination workspace. Centres publish verified stock,
                shelters declare urgent needs, and volunteers move matched bundles
                from door to door with confirmed handoffs.
              </p>
              <div className="mt-8 border-t border-[#E7E5DF] pt-6">
                <p className="font-editorial text-lg italic text-[#263D32]">
                  “Every donation deserves a destination.”
                </p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full overflow-hidden rounded-sm border border-[#E7E5DF]">
                <SafeImage
                  src={EDITORIAL_IMAGES.missionBundles}
                  alt="Neatly folded woollen blankets tied with natural cotton twine next to a quilted winter parka"
                  fallbackTitle="Prepared winter bundles"
                  className="h-full min-h-[340px] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-b border-[#E7E5DF] bg-[#F6F2E9] py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#718B73]">How it works</p>
              <h2 className="mt-3 font-editorial text-3xl text-[#263D32] sm:text-4xl">
                Three steps from community shelf to shelter warmth
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[#D5D2C9]">
              {HOW_IT_WORKS_STEPS.map((step, index) => (
                <div
                  key={step.number}
                  className={`${
                    index === 0
                      ? 'md:pr-10'
                      : index === 1
                        ? 'md:px-10'
                        : 'md:pl-10'
                  }`}
                >
                  <p className="font-mono text-sm font-medium text-[#D99A61]">{step.number}.</p>
                  <h3 className="mt-3 font-editorial text-2xl text-[#263D32]">{step.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#4D524C]">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Platform Roles */}
        <section id="roles" className="border-b border-[#E7E5DF] bg-[#FCFBF7] py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#718B73]">Built for three partners</p>
              <h2 className="mt-3 font-editorial text-3xl text-[#263D32] sm:text-4xl">
                One shared workflow for every hand in the chain
              </h2>
            </div>

            <div className="mt-14 space-y-16 lg:space-y-24">
              {PLATFORM_ROLES.map((role, index) => {
                const reversed = index % 2 === 1;
                return (
                  <div
                    key={role.roleKey}
                    className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-14"
                  >
                    <div
                      className={`overflow-hidden rounded-sm border border-[#E7E5DF] lg:col-span-6 ${
                        reversed ? 'lg:order-2' : ''
                      }`}
                    >
                      <SafeImage
                        src={role.image}
                        alt={role.imageAlt}
                        fallbackTitle={role.label}
                        className="h-full min-h-[280px] max-h-[420px] w-full object-cover"
                      />
                    </div>

                    <div
                      className={`flex flex-col justify-center lg:col-span-6 ${
                        reversed ? 'lg:order-1 lg:pr-6' : 'lg:pl-6'
                      }`}
                    >
                      <p className="text-xs font-medium text-[#D99A61]">{role.label}</p>
                      <h3 className="mt-2 font-editorial text-2xl leading-snug text-[#263D32] sm:text-3xl">
                        {role.headline}
                      </h3>
                      <p className="mt-4 text-base leading-relaxed text-[#4D524C]">
                        {role.description}
                      </p>
                      <div className="mt-6">
                        <Link
                          to={role.href}
                          className="inline-flex items-center gap-2 text-sm font-semibold text-[#263D32] underline underline-offset-4 transition-colors hover:text-[#D99A61]"
                        >
                          <span>{role.cta}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Impact / Coverage Section */}
        <section id="our-impact" className="border-b border-[#E7E5DF] bg-[#F6F2E9] py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="text-xs font-medium text-[#718B73]">Platform readiness</p>
                <h2 className="mt-2 font-editorial text-3xl text-[#263D32] sm:text-4xl">
                  Built to track every essential from shelf to shelter
                </h2>
              </div>
              <p className="text-xs text-[#5F645E]">
                Live impact totals appear once collection centres and shelters connect via AWS.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PLATFORM_COVERAGE.map((metric) => (
                <div
                  key={metric.label}
                  className="border border-[#E7E5DF] bg-[#FCFBF7] p-6 rounded-sm"
                >
                  <p className="text-xs font-medium text-[#5F645E]">{metric.label}</p>
                  <p className="mt-3 font-mono text-2xl font-medium text-[#263D32] tabular-nums">
                    {metric.value}
                  </p>
                  <p className="mt-2 text-xs text-[#737871]">{metric.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-[#FCFBF7] py-20 lg:py-28">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="font-editorial text-3xl leading-tight text-[#263D32] sm:text-5xl">
              Warmth travels further when we work together.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base text-[#5F645E]">
              Choose your role to explore the workspace in demonstration mode or prepare
              your organization for winter coordination.
            </p>
            <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to="/signup?role=collection_centre"
                className="inline-flex min-h-[46px] items-center justify-center rounded-sm bg-[#263D32] px-5 py-2.5 text-sm font-medium text-[#FCFBF7] transition-colors hover:bg-[#1D3027] whitespace-nowrap"
              >
                Register as a Collection Centre
              </Link>
              <Link
                to="/signup?role=shelter"
                className="inline-flex min-h-[46px] items-center justify-center rounded-sm border border-[#263D32] bg-[#FCFBF7] px-5 py-2.5 text-sm font-medium text-[#263D32] transition-colors hover:bg-[#F6F2E9] whitespace-nowrap"
              >
                Register as a Shelter
              </Link>
              <Link
                to="/signup?role=volunteer"
                className="inline-flex min-h-[46px] items-center justify-center rounded-sm bg-[#D99A61] px-5 py-2.5 text-sm font-semibold text-[#292D29] transition-colors hover:bg-[#C6864C] whitespace-nowrap"
              >
                Become a Volunteer
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
