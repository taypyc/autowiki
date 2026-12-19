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

export const CURATED_OPEN_VEHICLES: CuratedVehicleSeed[] = [
    {
        make: {
            slug: 'toyota',
            name: 'Toyota',
            country: 'Japan',
            foundedYear: 1937,
            summary:
                'Japanese multinational automotive manufacturer headquartered in Toyota City, Aichi, known for global mass-market reliability and hybrid powertrains.',
            wikidataQid: 'Q53268',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Toyota',
        },
        model: {
            slug: 'corolla',
            name: 'Corolla',
            bodyStyle: 'Hatchback / Sedan',
            segment: 'Compact (C-segment)',
            summary:
                'Series of compact cars manufactured by Toyota since 1966 and the best-selling automotive nameplate in history.',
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
                'Built on the Toyota New Global Architecture (TNGA-C) platform, the E210 Corolla introduced multi-link rear suspension and fifth-generation self-charging hybrid powertrains across global markets.',
            specs: {
                engine: '1.8L / 2.0L I4 Atkinson-cycle Hybrid',
                displacementCc: 1798,
                horsepower: 138,
                torqueNm: 142,
                transmission: 'e-CVT',
                drivetrain: 'FWD / E-Four AWD',
                mpgCombined: 50,
                curbWeightKg: 1370,
                lengthMm: 4370,
                wheelbaseMm: 2640,
                platform: 'TNGA-C (GA-C)',
                assembly: 'Japan, UK, Turkey, USA',
            },
            wikidataQid: 'Q54869214',
            wikipediaUrl:
                'https://en.wikipedia.org/wiki/Toyota_Corolla_(E210)',
            source: 'wikidata+epa+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText:
                'Structured identifiers from Wikidata (CC0); summary adapted from Wikipedia (CC BY-SA 4.0); emissions & fuel figures from EPA/EEA open data.',
        },
    },
    {
        make: {
            slug: 'volkswagen',
            name: 'Volkswagen',
            country: 'Germany',
            foundedYear: 1937,
            summary:
                'German motor vehicle manufacturer headquartered in Wolfsburg, flagship brand of the Volkswagen Group.',
            wikidataQid: 'Q246',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Volkswagen',
        },
        model: {
            slug: 'golf',
            name: 'Golf',
            bodyStyle: 'Hatchback',
            segment: 'Compact (C-segment)',
            summary:
                'Iconic European compact hatchback produced by Volkswagen since 1974 across eight generations.',
            wikidataQid: 'Q247',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Volkswagen_Golf',
        },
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
                'First Golf built on the modular MQB platform, shedding up to 100 kg over the Mk6 while offering TSI petrol, TDI diesel, GTE plug-in hybrid, and e-Golf electric variants.',
            specs: {
                engine: '1.4L / 1.5L TSI Turbocharged I4',
                displacementCc: 1498,
                horsepower: 148,
                torqueNm: 250,
                transmission: '6-speed manual / 7-speed DSG',
                drivetrain: 'FWD / 4Motion AWD',
                mpgCombined: 34,
                curbWeightKg: 1280,
                lengthMm: 4255,
                wheelbaseMm: 2637,
                platform: 'VW Group MQB',
                assembly: 'Wolfsburg & Zwickau (Germany), Puebla (Mexico)',
            },
            wikidataQid: 'Q1584785',
            wikipediaUrl:
                'https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7',
            source: 'wikidata+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText:
                'Structured identifiers from Wikidata (CC0); summary adapted from Wikipedia (CC BY-SA 4.0); EU CO2 specs from EEA open data.',
        },
    },
    {
        make: {
            slug: 'volkswagen',
            name: 'Volkswagen',
            country: 'Germany',
            foundedYear: 1937,
            summary:
                'German motor vehicle manufacturer headquartered in Wolfsburg, flagship brand of the Volkswagen Group.',
            wikidataQid: 'Q246',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Volkswagen',
        },
        model: {
            slug: 'golf',
            name: 'Golf',
            bodyStyle: 'Hatchback',
            segment: 'Compact (C-segment)',
            summary:
                'Iconic European compact hatchback produced by Volkswagen since 1974 across eight generations.',
            wikidataQid: 'Q247',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Volkswagen_Golf',
        },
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
                'Built on the updated MQB Evo architecture with 48V eTSI mild-hybrid powertrains, digital cockpit instrumentation, and Car2X local hazard communication.',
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
                platform: 'VW Group MQB Evo',
                assembly: 'Wolfsburg, Germany',
            },
            wikidataQid: 'Q64747255',
            wikipediaUrl:
                'https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk8',
            source: 'wikidata+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText:
                'Structured identifiers from Wikidata (CC0); summary adapted from Wikipedia (CC BY-SA 4.0); EU CO2 specs from EEA open data.',
        },
    },
    {
        make: {
            slug: 'porsche',
            name: 'Porsche',
            country: 'Germany',
            foundedYear: 1931,
            summary:
                'German high-performance sports car, SUV, and sedan manufacturer headquartered in Stuttgart.',
            wikidataQid: 'Q40993',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Porsche',
        },
        model: {
            slug: '911',
            name: '911',
            bodyStyle: 'Coupe / Cabriolet',
            segment: 'Sports car',
            summary:
                'Rear-engined flat-six sports car continuously produced by Porsche since 1964.',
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
                'The 992 generation adopted a wider aluminum-intensive body across all Carrera variants, an 8-speed PDK dual-clutch transmission, and later introduced T-Hybrid electrification in the 992.2 GTS.',
            specs: {
                engine: '3.0L Twin-Turbocharged Flat-6',
                displacementCc: 2981,
                horsepower: 379,
                torqueNm: 450,
                transmission: '8-speed PDK / 7-speed manual',
                drivetrain: 'RWD / AWD',
                mpgCombined: 20,
                curbWeightKg: 1505,
                lengthMm: 4519,
                wheelbaseMm: 2450,
                platform: 'Porsche MMB',
                assembly: 'Stuttgart-Zuffenhausen, Germany',
            },
            wikidataQid: 'Q59277952',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Porsche_992',
            source: 'wikidata+epa+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText:
                'Structured identifiers from Wikidata (CC0); summary adapted from Wikipedia (CC BY-SA 4.0); specs from EPA/EEA open data.',
        },
    },
    {
        make: {
            slug: 'tesla',
            name: 'Tesla',
            country: 'United States',
            foundedYear: 2003,
            summary:
                'American multinational automotive and clean energy company specializing in battery electric vehicles and energy storage.',
            wikidataQid: 'Q478214',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Tesla,_Inc.',
        },
        model: {
            slug: 'model-3',
            name: 'Model 3',
            bodyStyle: 'Sedan',
            segment: 'Compact Executive EV',
            summary:
                'Battery-electric four-door fastback sedan introduced in 2017 and one of the highest-volume electric cars globally.',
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
                'Aerodynamically revised Model 3 achieving a 0.219 drag coefficient, improved acoustic glass, retuned frequency-selective dampers, and stalkless steering wheel controls.',
            specs: {
                engine: 'Permanent Magnet Synchronous Motor (RWD / Dual Motor AWD)',
                horsepower: 279,
                torqueNm: 420,
                transmission: '1-speed direct drive',
                drivetrain: 'RWD / Dual-Motor AWD',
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
            attributionText:
                'Structured identifiers from Wikidata (CC0); EV battery/range metrics aligned with Open EV Data & EPA open data.',
        },
    },
    {
        make: {
            slug: 'hyundai',
            name: 'Hyundai',
            country: 'South Korea',
            foundedYear: 1967,
            summary:
                'South Korean multinational automotive manufacturer headquartered in Seoul and core member of Hyundai Motor Group.',
            wikidataQid: 'Q55931',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Hyundai_Motor_Company',
        },
        model: {
            slug: 'ioniq-5',
            name: 'IONIQ 5',
            bodyStyle: 'Crossover SUV',
            segment: 'Compact Crossover EV',
            summary:
                'Dedicated battery-electric compact crossover built on the 800-volt E-GMP platform with retro-futuristic Parametric Pixel styling.',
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
                'First production model on the Hyundai-Kia E-GMP architecture, featuring 800V ultra-fast DC charging (10–80% in ~18 minutes), Vehicle-to-Load (V2L) power export, and a 3,000 mm flat-floor wheelbase.',
            specs: {
                engine: 'Single Rear / Dual Motor Permanent Magnet',
                horsepower: 225,
                torqueNm: 350,
                transmission: '1-speed direct drive',
                drivetrain: 'RWD / AWD',
                batteryKwh: 77.4,
                rangeKm: 507,
                curbWeightKg: 1985,
                lengthMm: 4635,
                wheelbaseMm: 3000,
                platform: 'Hyundai-Kia E-GMP',
                assembly: 'Ulsan (South Korea), Indonesia, USA',
            },
            wikidataQid: 'Q105641432',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Hyundai_Ioniq_5',
            source: 'wikidata+open-ev-data+epa',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText:
                'Structured identifiers from Wikidata (CC0); summary adapted from Wikipedia (CC BY-SA 4.0); EV charging & range data from Open EV Data / EPA.',
        },
    },
    {
        make: {
            slug: 'honda',
            name: 'Honda',
            country: 'Japan',
            foundedYear: 1948,
            summary:
                'Japanese multinational conglomerate known globally for automobiles, motorcycles, and power equipment.',
            wikidataQid: 'Q9584',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Honda',
        },
        model: {
            slug: 'civic',
            name: 'Civic',
            bodyStyle: 'Sedan / Hatchback',
            segment: 'Compact (C-segment)',
            summary:
                'Long-running compact car line produced by Honda since 1972, spanning economy hybrids to the Type R hot hatch.',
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
                'The eleventh-generation Civic returned to cleaner, horizontal interior ergonomics with a honeycomb dash mesh and introduced Honda e:HEV two-motor hybrid propulsion across Europe and North America.',
            specs: {
                engine: '2.0L e:HEV Two-Motor Hybrid I4',
                displacementCc: 1993,
                horsepower: 181,
                torqueNm: 315,
                transmission: 'e-CVT (direct-drive clutch)',
                drivetrain: 'FWD',
                mpgCombined: 49,
                curbWeightKg: 1455,
                lengthMm: 4551,
                wheelbaseMm: 2735,
                platform: 'Honda Architecture (HA)',
                assembly: 'Japan, Canada, USA, Thailand',
            },
            wikidataQid: 'Q106642466',
            wikipediaUrl:
                'https://en.wikipedia.org/wiki/Honda_Civic_(eleventh_generation)',
            source: 'wikidata+epa+eea',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText:
                'Structured identifiers from Wikidata (CC0); summary adapted from Wikipedia (CC BY-SA 4.0); specs from EPA/EEA open data.',
        },
    },
    {
        make: {
            slug: 'ford',
            name: 'Ford',
            country: 'United States',
            foundedYear: 1903,
            summary:
                'American multinational automobile manufacturer headquartered in Dearborn, Michigan.',
            wikidataQid: 'Q44294',
            wikipediaUrl: 'https://en.wikipedia.org/wiki/Ford_Motor_Company',
        },
        model: {
            slug: 'mustang',
            name: 'Mustang',
            bodyStyle: 'Coupe / Convertible',
            segment: 'Pony / Sports car',
            summary:
                'Iconic American front-engine, rear-wheel-drive sports car continuously produced since 1964.',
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
                'Evolution of Ford’s rear-wheel-drive pony car retaining the naturally aspirated 5.0L Coyote V8 with dual throttle bodies alongside an updated 2.3L EcoBoost and an electronic drift brake.',
            specs: {
                engine: '5.0L Coyote Gen-4 Naturally Aspirated V8',
                displacementCc: 5038,
                horsepower: 480,
                torqueNm: 563,
                transmission: '6-speed Getrag/Tremec manual / 10-speed auto',
                drivetrain: 'RWD',
                mpgCombined: 18,
                curbWeightKg: 1738,
                lengthMm: 4811,
                wheelbaseMm: 2718,
                platform: 'Ford D2C / S650',
                assembly: 'Flat Rock Assembly Plant, Michigan, USA',
            },
            wikidataQid: 'Q113987616',
            wikipediaUrl:
                'https://en.wikipedia.org/wiki/Ford_Mustang_(seventh_generation)',
            source: 'wikidata+epa+nhtsa',
            sourceLicense: 'CC0 / CC BY-SA 4.0',
            attributionText:
                'Structured identifiers from Wikidata (CC0); summary adapted from Wikipedia (CC BY-SA 4.0); specs from US EPA & NHTSA public domain data.',
        },
    },
];
