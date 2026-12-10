import type { GuideCountry } from "./countries.js";
import type { SourceLink } from "./guide-types.js";

export interface HousingSite {
  name: string;
  host: string;
  url: string;
  /** What it is best for, in a few words. */
  note: string;
  /** Icon in `apps/web/public/logos/<logo>.webp` (owner's trademark, shown only to identify the link). */
  logo?: string;
}

export interface CountryHousingSites {
  code: GuideCountry;
  sites: readonly HousingSite[];
  /** The government's page on renters' rights, deposits and contracts. */
  rights: SourceLink | null;
}

const site = (name: string, url: string, note: string, logo?: string): HousingSite => ({
  name,
  host: new URL(url).hostname.replace(/^www\./, ""),
  url,
  note,
  ...(logo === undefined ? {} : { logo }),
});

const rights = (label: string, url: string): SourceLink => ({
  label,
  host: new URL(url).hostname.replace(/^www\./, ""),
  url,
  checkedAt: "2026-12-09",
});

/**
 * Well-known rental sites per country (Dec 2026). Landed is not paid by any of them and does not
 * rank them; the order is roughly how widely each is used. Never pay a deposit before a viewing.
 */
export const HOUSING_SITES: readonly CountryHousingSites[] = Object.freeze([
  {
    code: "US",
    sites: [
      site("Zillow Rentals", "https://www.zillow.com/rent/", "Largest listing site"),
      site("Apartments.com", "https://www.apartments.com/", "Managed apartment buildings"),
      site("PadMapper", "https://www.padmapper.com/", "Map search", "padmapper"),
      site("HotPads", "https://hotpads.com/", "Rooms and apartments on a map", "hotpads"),
      site("SpareRoom", "https://www.spareroom.com/", "Rooms in shared homes", "spareroom"),
    ],
    rights: rights(
      "Tenant rights by state (HUD)",
      "https://www.hud.gov/topics/rental_assistance/tenantrights",
    ),
  },
  {
    code: "CA",
    sites: [
      site("Rentals.ca", "https://rentals.ca/", "Apartments across Canada"),
      site("PadMapper", "https://www.padmapper.com/", "Map search", "padmapper"),
      site("Kijiji Real Estate", "https://www.kijiji.ca/", "Rooms and sublets"),
      site("Places4Students", "https://www.places4students.com/", "Near your campus"),
    ],
    rights: rights("Renting a home (CMHC)", "https://www.cmhc-schl.gc.ca/consumers/renting-a-home"),
  },
  {
    code: "GB",
    sites: [
      site(
        "Rightmove",
        "https://www.rightmove.co.uk/property-to-rent.html",
        "Largest listing site",
      ),
      site("Zoopla", "https://www.zoopla.co.uk/to-rent/", "Flats and houses"),
      site("SpareRoom", "https://www.spareroom.co.uk/", "Rooms in shared homes", "spareroom"),
      site("OpenRent", "https://www.openrent.co.uk/", "Rent straight from landlords"),
    ],
    rights: rights("Private renting (GOV.UK)", "https://www.gov.uk/private-renting"),
  },
  {
    code: "DE",
    sites: [
      site("WG-Gesucht", "https://www.wg-gesucht.de/en/", "Shared flats (WG)"),
      site("ImmobilienScout24", "https://www.immobilienscout24.de/", "Largest listing site"),
      site("Studierendenwerke", "https://www.studierendenwerke.de/", "Student halls (public)"),
    ],
    rights: null,
  },
  {
    code: "AU",
    sites: [
      site("realestate.com.au", "https://www.realestate.com.au/rent/", "Largest listing site"),
      site("Domain", "https://www.domain.com.au/rent/", "Apartments and houses"),
      site("Flatmates.com.au", "https://flatmates.com.au/", "Rooms in shared homes"),
    ],
    rights: null,
  },
  {
    code: "IE",
    sites: [
      site("Daft.ie", "https://www.daft.ie/property-for-rent/ireland", "Largest listing site"),
      site("Rent.ie", "https://www.rent.ie/", "Apartments and houses"),
    ],
    rights: rights("Residential Tenancies Board", "https://rtb.ie/"),
  },
  {
    code: "NL",
    sites: [
      site("Pararius", "https://www.pararius.com/english", "Rentals in English"),
      site("Funda", "https://www.funda.nl/en/", "Largest listing site"),
      site("Kamernet", "https://kamernet.nl/en", "Rooms and studios"),
    ],
    rights: rights(
      "Rented housing (Government.nl)",
      "https://www.government.nl/topics/housing/rented-housing",
    ),
  },
  {
    code: "NZ",
    sites: [
      site(
        "Trade Me Property",
        "https://www.trademe.co.nz/a/property/residential/rent",
        "Largest listing site",
      ),
      site("realestate.co.nz", "https://www.realestate.co.nz/residential/rental", "Rentals"),
    ],
    rights: rights("Tenancy Services", "https://www.tenancy.govt.nz/"),
  },
  {
    code: "SG",
    sites: [
      site(
        "PropertyGuru",
        "https://www.propertyguru.com.sg/property-for-rent",
        "Largest listing site",
      ),
      site("99.co", "https://www.99.co/singapore/rent", "Rooms and condos"),
    ],
    rights: null,
  },
  {
    code: "AE",
    sites: [
      site("Bayut", "https://www.bayut.com/to-rent/property/uae/", "Largest listing site"),
      site(
        "Property Finder",
        "https://www.propertyfinder.ae/en/rent/properties-for-rent.html",
        "Apartments and villas",
      ),
      site("dubizzle", "https://dubai.dubizzle.com/property-for-rent/", "Rooms and flatshares"),
    ],
    rights: rights("Dubai Land Department", "https://dubailand.gov.ae/en/"),
  },
  {
    code: "IN",
    sites: [
      site("NoBroker", "https://www.nobroker.in/", "No broker fees"),
      site("MagicBricks", "https://www.magicbricks.com/", "Largest listing site"),
      site("99acres", "https://www.99acres.com/", "Apartments and PGs"),
    ],
    rights: null,
  },
  {
    code: "TR",
    sites: [
      site("Sahibinden", "https://www.sahibinden.com/en", "Largest listing site"),
      site("Hepsiemlak", "https://www.hepsiemlak.com/en", "Apartments"),
    ],
    rights: null,
  },
] satisfies readonly CountryHousingSites[]);

/** Student housing sites that work in many countries. */
export const STUDENT_HOUSING_SITES: readonly HousingSite[] = Object.freeze([
  site("Amber", "https://amberstudent.com/", "Student halls worldwide", "amber"),
  site("Student.com", "https://www.student.com/", "Student halls worldwide", "student-com"),
]);

export function housingSitesFor(code: GuideCountry | null): CountryHousingSites | null {
  return HOUSING_SITES.find((h) => h.code === code) ?? null;
}
