import {
	mysqlTable,
	serial,
	int,
	text,
	varchar,
	timestamp,
	json,
	mysqlEnum
} from 'drizzle-orm/mysql-core';
import type {
	ScreeningAnalysisResult,
	ScreeningDraftPayload,
	ScreeningParentSummary,
	ScreeningSummary
} from '$lib/screening/types';

export const task = mysqlTable('task', {
	id: serial('id').primaryKey(),
	title: text('title').notNull(),
	priority: int('priority').notNull().default(1)
});

export const screeningStatus = mysqlEnum('screening_status', ['DRAFT', 'READY', 'ANALYZED']);

export const screening = mysqlTable('screening', {
	id: varchar('id', { length: 36 }).primaryKey(),
	createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
	updatedAt: timestamp('updated_at', { fsp: 3 })
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull(),
	status: screeningStatus.default('DRAFT').notNull(),
	registrationNumber: varchar('registration_number', { length: 80 }),
	name: varchar('name', { length: 255 }),
	birthPlace: varchar('birth_place', { length: 160 }),
	birthDate: varchar('birth_date', { length: 10 }),
	ageMonths: int('age_months'),
	gender: varchar('gender', { length: 40 }),
	address: text('address'),
	guardianName: varchar('guardian_name', { length: 255 }),
	schoolYear: varchar('school_year', { length: 40 }),
	screeningDate: varchar('screening_date', { length: 10 }),
	rawPayload: json('raw_payload').$type<ScreeningDraftPayload>().notNull(),
	summary: json('summary').$type<ScreeningSummary>().notNull(),
	analysisResult: json('analysis_result').$type<ScreeningAnalysisResult>(),
	parentSummary: json('parent_summary').$type<ScreeningParentSummary>()
});

export * from './auth.schema';
