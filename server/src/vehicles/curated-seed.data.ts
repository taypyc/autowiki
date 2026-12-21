import { VehicleSpecs } from '../database/schema';

export interface CuratedVehicleSeed {
    make: {
        slug: string;
        name: string;
        country: string;
        foundedYear: number;
        summary: string;
        wikidataQid: string;
        wikipediaUrl: string;
    };
    model: {
        slug: string;
        name: string;
        bodyStyle: string;
        segment: string;
        summary: string;
        wikidataQid: string;
        wikipediaUrl: string;
    };
    generation: {
        slug: string;
        name: string;
        yearStart: number;
        yearEnd: number | null;
        bodyStyle: string;
        fuelType: string;
        powerKw: number;
        co2Gkm: number;
        summary: string;
        specs: VehicleSpecs;
        wikidataQid: string;
        wikipediaUrl: string;
        source: string;
        sourceLicense: string;
        attributionText: string;
    };
    media?: {
        imageUrl: string;
        thumbUrl?: string;
        caption: string;
        author: string;
        license: string;
        sourceUrl: string;
    };
}

const VW_MAKE = {
    slug: 'volkswagen',
    name: 'Volkswagen',
    country: 'Germany',
    foundedYear: 1937,
    summary: 'German automaker based in Wolfsburg.',
    wikidataQid: 'Q246',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Volkswagen',
};

const GOLF_MODEL = {
    slug: 'golf',
    name: 'Golf',
    bodyStyle: 'Hatchback',
    segment: 'C-segment',
    summary: 'Compact hatchback produced since 1974.',
    wikidataQid: 'Q247',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Volkswagen_Golf',
};

export const CURATED_OPEN_VEHICLES: CuratedVehicleSeed[] = [
    {
        make: {
            slug: 'toyota',
            name: 'Toyota',
            country: 'Japan',
            foundedYear: 1937,
            summary: 'Japanese automaker headquartered in Toyota City.',
            wikidataQid: 'Q53268',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Toyota',
        },
        model: {
            slug: 'corolla',
            name: 'Corolla',
            bodyStyle: 'Hatchback / Sedan',
            segment: 'C-segment',
            summary: 'Compact car line produced by Toyota since 1966.',
            wikidataQid: 'Q243543',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Toyota_Corolla',
        },
        generation: {
            slug: 'toyota-corolla-e210',
            name: 'Twelfth Generation (E210)',
            yearStart: 2018,
            yearEnd: null,
            bodyStyle: 'Hatchback',
            fuelType: 'Hybrid',
            powerKw: 103,
            co2Gkm: 102,
            summary:
                'Built on the TNGA-C platform with multi-link rear suspension and 1.8L/2.0L hybrid powertrains.',
            specs: {
                engine: '1.8L / 2.0L I4 Hybrid',
                displacementCc: 1798,
                horsepower: 138,
                torqueNm: 142,
                transmission: 'e-CVT',
                drivetrain: 'FWD / E-Four AWD',
                mpgCombined: 50,
                curbWeightKg: 1370,
                lengthMm: 4370,
                wheelbaseMm: 2640,
                platform: 'TNGA-C',
                assembly: 'Japan, UK, Turkey, USA',
            },
            wikidataQid: 'Q54869214',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Toyota_Corolla_(E210)',
            source: 'wikidata+epa+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText: 'Wikidata (CC0), Wikipedia (CC BY-SA 4.0), EPA/EEA.',
        },
    },
    {
        make: VW_MAKE,
        model: GOLF_MODEL,
        generation: {
            slug: 'volkswagen-golf-mk7',
            name: 'Mk7 (5G)',
            yearStart: 2012,
            yearEnd: 2020,
            bodyStyle: 'Hatchback',
            fuelType: 'Petrol',
            powerKw: 110,
            co2Gkm: 119,
            summary:
                'First Golf on the MQB platform, lighter than the Mk6 with TSI, TDI, GTE, and e-Golf variants.',
            specs: {
                engine: '1.4L / 1.5L TSI I4',
                displacementCc: 1498,
                horsepower: 148,
                torqueNm: 250,
                transmission: '6-speed manual / 7-speed DSG',
                drivetrain: 'FWD / 4Motion AWD',
                mpgCombined: 34,
                curbWeightKg: 1280,
                lengthMm: 4255,
                wheelbaseMm: 2637,
                platform: 'MQB',
                assembly: 'Germany, Mexico',
            },
            wikidataQid: 'Q1584785',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7',
            source: 'wikidata+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText: 'Wikidata (CC0), Wikipedia (CC BY-SA 4.0), EEA.',
        },
    },
    {
        make: VW_MAKE,
        model: GOLF_MODEL,
        generation: {
            slug: 'volkswagen-golf-mk8',
            name: 'Mk8 (CD)',
            yearStart: 2019,
            yearEnd: null,
            bodyStyle: 'Hatchback',
            fuelType: 'Mild Hybrid',
            powerKw: 110,
            co2Gkm: 121,
            summary:
                'Built on MQB Evo with 48V eTSI mild-hybrid options and a digital cockpit.',
            specs: {
                engine: '1.5L eTSI 48V Mild Hybrid I4',
                displacementCc: 1498,
                horsepower: 148,
                torqueNm: 250,
                transmission: '7-speed DSG',
                drivetrain: 'FWD / 4Motion AWD',
                curbWeightKg: 1340,
                lengthMm: 4284,
                wheelbaseMm: 2636,
                platform: 'MQB Evo',
                assembly: 'Wolfsburg, Germany',
            },
            wikidataQid: 'Q64747255',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk8',
            source: 'wikidata+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText: 'Wikidata (CC0), Wikipedia (CC BY-SA 4.0), EEA.',
        },
    },
    {
        make: {
            slug: 'porsche',
            name: 'Porsche',
            country: 'Germany',
            foundedYear: 1931,
            summary: 'German sports car manufacturer based in Stuttgart.',
            wikidataQid: 'Q40993',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Porsche',
        },
        model: {
            slug: '911',
            name: '911',
            bodyStyle: 'Coupe / Cabriolet',
            segment: 'Sports car',
            summary: 'Rear-engined flat-six sports car built since 1964.',
            wikidataQid: 'Q185697',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Porsche_911',
        },
        generation: {
            slug: 'porsche-911-992',
            name: 'Eighth Generation (992)',
            yearStart: 2019,
            yearEnd: null,
            bodyStyle: 'Coupe',
            fuelType: 'Petrol',
            powerKw: 283,
            co2Gkm: 233,
            summary:
                'Wider aluminum-heavy body across all Carrera trims, 8-speed PDK, and T-Hybrid added on the 992.2 GTS.',
            specs: {
                engine: '3.0L Twin-Turbo Flat-6',
                displacementCc: 2981,
                horsepower: 379,
                torqueNm: 450,
                transmission: '8-speed PDK / 7-speed manual',
                drivetrain: 'RWD / AWD',
                mpgCombined: 20,
                curbWeightKg: 1505,
                lengthMm: 4519,
                wheelbaseMm: 2450,
                platform: 'MMB',
                assembly: 'Stuttgart-Zuffenhausen, Germany',
            },
            wikidataQid: 'Q59277952',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Porsche_992',
            source: 'wikidata+epa+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText: 'Wikidata (CC0), Wikipedia (CC BY-SA 4.0), EPA/EEA.',
        },
    },
    {
        make: {
            slug: 'tesla',
            name: 'Tesla',
            country: 'United States',
            foundedYear: 2003,
            summary: 'US electric vehicle and energy company.',
            wikidataQid: 'Q478214',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Tesla,_Inc.',
        },
        model: {
            slug: 'model-3',
            name: 'Model 3',
            bodyStyle: 'Sedan',
            segment: 'Compact EV',
            summary: 'Four-door electric sedan introduced in 2017.',
            wikidataQid: 'Q7703007',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Tesla_Model_3',
        },
        generation: {
            slug: 'tesla-model-3-highland',
            name: 'Refresh (Project Highland)',
            yearStart: 2023,
            yearEnd: null,
            bodyStyle: 'Sedan',
            fuelType: 'Electric',
            powerKw: 208,
            co2Gkm: 0,
            summary:
                'Updated Model 3 with 0.219 Cd aero, acoustic glass, revised dampers, and stalkless controls.',
            specs: {
                engine: 'Permanent Magnet Motor (RWD / Dual Motor AWD)',
                horsepower: 279,
                torqueNm: 420,
                transmission: '1-speed direct drive',
                drivetrain: 'RWD / AWD',
                batteryKwh: 60,
                rangeKm: 513,
                curbWeightKg: 1765,
                lengthMm: 4720,
                wheelbaseMm: 2875,
                assembly: 'Fremont (USA), Shanghai (China)',
            },
            wikidataQid: 'Q122170933',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Tesla_Model_3',
            source: 'wikidata+open-ev-data+epa',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText: 'Wikidata (CC0), Open EV Data, EPA.',
        },
    },
    {
        make: {
            slug: 'hyundai',
            name: 'Hyundai',
            country: 'South Korea',
            foundedYear: 1967,
            summary: 'South Korean automaker headquartered in Seoul.',
            wikidataQid: 'Q55931',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Hyundai_Motor_Company',
        },
        model: {
            slug: 'ioniq-5',
            name: 'IONIQ 5',
            bodyStyle: 'Crossover SUV',
            segment: 'Compact EV',
            summary: 'Electric crossover built on the 800V E-GMP platform.',
            wikidataQid: 'Q97446376',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Hyundai_Ioniq_5',
        },
        generation: {
            slug: 'hyundai-ioniq-5-ne',
            name: 'First Generation (NE)',
            yearStart: 2021,
            yearEnd: null,
            bodyStyle: 'SUV',
            fuelType: 'Electric',
            powerKw: 168,
            co2Gkm: 0,
            summary:
                'First E-GMP production car, with 800V fast charging (10-80% in ~18 min), V2L output, and a 3,000 mm wheelbase.',
            specs: {
                engine: 'Single Rear / Dual Motor',
                horsepower: 225,
                torqueNm: 350,
                transmission: '1-speed direct drive',
                drivetrain: 'RWD / AWD',
                batteryKwh: 77.4,
                rangeKm: 507,
                curbWeightKg: 1985,
                lengthMm: 4635,
                wheelbaseMm: 3000,
                platform: 'E-GMP',
                assembly: 'South Korea, Indonesia, USA',
            },
            wikidataQid: 'Q105641432',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Hyundai_Ioniq_5',
            source: 'wikidata+open-ev-data+epa',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText: 'Wikidata (CC0), Wikipedia (CC BY-SA 4.0), Open EV Data / EPA.',
        },
    },
    {
        make: {
            slug: 'honda',
            name: 'Honda',
            country: 'Japan',
            foundedYear: 1948,
            summary: 'Japanese manufacturer of cars, motorcycles, and engines.',
            wikidataQid: 'Q9584',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Honda',
        },
        model: {
            slug: 'civic',
            name: 'Civic',
            bodyStyle: 'Sedan / Hatchback',
            segment: 'C-segment',
            summary: 'Compact car produced by Honda since 1972.',
            wikidataQid: 'Q216747',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Honda_Civic',
        },
        generation: {
            slug: 'honda-civic-fe-fl',
            name: 'Eleventh Generation (FE/FL)',
            yearStart: 2021,
            yearEnd: null,
            bodyStyle: 'Hatchback',
            fuelType: 'Hybrid',
            powerKw: 135,
            co2Gkm: 108,
            summary:
                'Cleaner interior layout with the 2.0L e:HEV two-motor hybrid powertrain across Europe and North America.',
            specs: {
                engine: '2.0L e:HEV Hybrid I4',
                displacementCc: 1993,
                horsepower: 181,
                torqueNm: 315,
                transmission: 'e-CVT',
                drivetrain: 'FWD',
                mpgCombined: 49,
                curbWeightKg: 1455,
                lengthMm: 4551,
                wheelbaseMm: 2735,
                platform: 'Honda Architecture',
                assembly: 'Japan, Canada, USA, Thailand',
            },
            wikidataQid: 'Q106642466',
            wikipediaUrl:
                'https://en.wikipedia.org/wiki/Honda_Civic_(eleventh_generation)',
            source: 'wikidata+epa+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText: 'Wikidata (CC0), Wikipedia (CC BY-SA 4.0), EPA/EEA.',
        },
    },
    {
        make: {
            slug: 'ford',
            name: 'Ford',
            country: 'United States',
            foundedYear: 1903,
            summary: 'US automaker based in Dearborn, Michigan.',
            wikidataQid: 'Q44294',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Ford_Motor_Company',
        },
        model: {
            slug: 'mustang',
            name: 'Mustang',
            bodyStyle: 'Coupe / Convertible',
            segment: 'Sports car',
            summary: 'Front-engine, rear-wheel-drive coupe built since 1964.',
            wikidataQid: 'Q183476',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Ford_Mustang',
        },
        generation: {
            slug: 'ford-mustang-s650',
            name: 'Seventh Generation (S650)',
            yearStart: 2023,
            yearEnd: null,
            bodyStyle: 'Coupe',
            fuelType: 'Petrol',
            powerKw: 358,
            co2Gkm: 279,
            summary:
                'Keeps the 5.0L Coyote V8 with dual throttle bodies alongside the 2.3L EcoBoost.',
            specs: {
                engine: '5.0L Coyote V8',
                displacementCc: 5038,
                horsepower: 480,
                torqueNm: 563,
                transmission: '6-speed manual / 10-speed auto',
                drivetrain: 'RWD',
                mpgCombined: 18,
                curbWeightKg: 1738,
                lengthMm: 4811,
                wheelbaseMm: 2718,
                platform: 'S650',
                assembly: 'Flat Rock, Michigan, USA',
            },
            wikidataQid: 'Q113987616',
            wikipediaUrl:
                'https://en.wikipedia.org/wiki/Ford_Mustang_(seventh_generation)',
            source: 'wikidata+epa+nhtsa',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText: 'Wikidata (CC0), Wikipedia (CC BY-SA 4.0), EPA/NHTSA.',
        },
    },
];
