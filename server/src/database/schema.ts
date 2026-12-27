import {
    AnyPgColumn,
    boolean,
    index,
    integer,
    jsonb,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
    varchar,
} from 'drizzle-orm/pg-core';

export type CommentEntityType = 'global' | 'make' | 'model' | 'generation';

export interface VehicleSpecs {
    engine?: string;
    displacementCc?: number;
    horsepower?: number;
    torqueNm?: number;
    transmission?: string;
    drivetrain?: string;
    batteryKwh?: number;
    rangeKm?: number;
    mpgCombined?: number;
    curbWeightKg?: number;
    lengthMm?: number;
    wheelbaseMm?: number;
    platform?: string;
    assembly?: string;
    [key: string]: string | number | boolean | null | undefined;
}

export const makes = pgTable(
    'makes',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        slug: varchar('slug', { length: 120 }).notNull().unique(),
        name: varchar('name', { length: 120 }).notNull(),
        country: varchar('country', { length: 100 }),
        foundedYear: integer('founded_year'),
        logoUrl: text('logo_url'),
        summary: text('summary'),
        wikidataQid: varchar('wikidata_qid', { length: 32 }).unique(),
        wikipediaUrl: text('wikipedia_url'),
        sourceLicense: varchar('source_license', { length: 100 })
            .notNull()
            .default('CC0 / CC BY-SA 4.0'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    (table) => [index('idx_makes_name').on(table.name)]
);

export const models = pgTable(
    'models',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        makeId: uuid('make_id')
            .notNull()
            .references(() => makes.id, { onDelete: 'cascade' }),
        slug: varchar('slug', { length: 160 }).notNull(),
        name: varchar('name', { length: 160 }).notNull(),
        bodyStyle: varchar('body_style', { length: 80 }),
        segment: varchar('segment', { length: 80 }),
        summary: text('summary'),
        wikidataQid: varchar('wikidata_qid', { length: 32 }).unique(),
        wikipediaUrl: text('wikipedia_url'),
        sourceLicense: varchar('source_license', { length: 100 })
            .notNull()
            .default('CC0 / CC BY-SA 4.0'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    (table) => [
        uniqueIndex('uq_models_make_slug').on(table.makeId, table.slug),
        index('idx_models_make_id').on(table.makeId),
    ]
);

export const generations = pgTable(
    'generations',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        modelId: uuid('model_id')
            .notNull()
            .references(() => models.id, { onDelete: 'cascade' }),
        slug: varchar('slug', { length: 200 }).notNull().unique(),
        name: varchar('name', { length: 200 }).notNull(),
        yearStart: integer('year_start'),
        yearEnd: integer('year_end'),
        bodyStyle: varchar('body_style', { length: 80 }),
        fuelType: varchar('fuel_type', { length: 80 }),
        powerKw: integer('power_kw'),
        co2Gkm: integer('co2_g_km'),
        summary: text('summary'),
        specs: jsonb('specs').$type<VehicleSpecs>().notNull().default({}),
        wikidataQid: varchar('wikidata_qid', { length: 32 }).unique(),
        wikipediaUrl: text('wikipedia_url'),
        source: varchar('source', { length: 64 }).notNull().default('wikidata'),
        sourceLicense: varchar('source_license', { length: 100 })
            .notNull()
            .default('CC BY-SA 4.0'),
        attributionText: text('attribution_text'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    (table) => [
        index('idx_generations_model_id').on(table.modelId),
        index('idx_generations_year_start').on(table.yearStart),
        index('idx_generations_fuel_type').on(table.fuelType),
    ]
);

export const vehicleMedia = pgTable(
    'vehicle_media',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        generationId: uuid('generation_id')
            .notNull()
            .references(() => generations.id, { onDelete: 'cascade' }),
        imageUrl: text('image_url').notNull(),
        thumbUrl: text('thumb_url'),
        caption: text('caption'),
        author: varchar('author', { length: 255 }),
        license: varchar('license', { length: 100 })
            .notNull()
            .default('CC BY-SA 4.0'),
        sourceUrl: text('source_url'),
        isPrimary: boolean('is_primary').notNull().default(false),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    (table) => [index('idx_vehicle_media_generation_id').on(table.generationId)]
);

export const comments = pgTable(
    'comments',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        entityType: varchar('entity_type', { length: 32 })
            .$type<CommentEntityType>()
            .notNull()
            .default('global'),
        entityId: uuid('entity_id'),
        parentId: uuid('parent_id').references((): AnyPgColumn => comments.id, {
            onDelete: 'cascade',
        }),
        userId: uuid('user_id').references(() => users.id, {
            onDelete: 'set null',
        }),
        author: varchar('author', { length: 100 }).notNull(),
        email: varchar('email', { length: 255 }).notNull(),
        homePage: text('home_page'),
        title: text('title').notNull(),
        votes: integer('votes').notNull().default(0),
        attachmentName: varchar('attachment_name', { length: 255 }),
        attachmentType: varchar('attachment_type', { length: 64 }),
        attachmentSize: integer('attachment_size'),
        attachmentData: text('attachment_data'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    (table) => [
        index('idx_comments_parent_id').on(table.parentId),
        index('idx_comments_created_at').on(table.createdAt.desc()),
        index('idx_comments_entity').on(
            table.entityType,
            table.entityId,
            table.createdAt.desc()
        ),
    ]
);

export const users = pgTable('users', {
    id: uuid('id').primaryKey().defaultRandom(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull(),
    passwordHash: text('password_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
});

export const commentVotes = pgTable(
    'comment_votes',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        commentId: uuid('comment_id')
            .notNull()
            .references(() => comments.id, { onDelete: 'cascade' }),
        userId: uuid('user_id')
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }),
        delta: integer('delta').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    (table) => [
        uniqueIndex('uq_comment_votes_comment_user').on(
            table.commentId,
            table.userId
        ),
    ]
);

export type MakeRow = typeof makes.$inferSelect;
export type ModelRow = typeof models.$inferSelect;
export type GenerationRow = typeof generations.$inferSelect;
export type VehicleMediaRow = typeof vehicleMedia.$inferSelect;
export type CommentRow = typeof comments.$inferSelect;
export type NewCommentRow = typeof comments.$inferInsert;
export type CommentVoteRow = typeof commentVotes.$inferSelect;
export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
