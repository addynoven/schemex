---
type: "scheme"
id: "gpcs"
slug: "gpcs"
title: "General Poor Class Scholarship (Class 6 to 8)"
ministry: "School Education Department"
ministry_ref: "../../../ministries/state-school-education-department.md"
government_level: "state"
state: "Madhya Pradesh"
category: "Education"
official_source: "https://www.myscheme.gov.in/schemes/gpcs"
official_portal: ""
eligibility_parse_status: "partial"
last_verified_at: "2026-12-18"
tags:
  - "Student"
  - "Scholarship"
  - "BPL"
  - "Government School"
---

# General Poor Class Scholarship (Class 6 to 8)

## 1. Overview
Under this scheme, scholarships are provided to students studying in Classes 6 to 8 in government schools. Students whose annual family income is less than ₹1,00,000/- and who belong to the Below Poverty Line (BPL) category are eligible for the benefits.

## 2. Benefits
**Cash**

- Girl students will receive a scholarship of ₹300/- per year.
  - Boy students will receive a scholarship of ₹200/- per year.

**Note:** The scholarship amount is directly transferred to the student's bank account.

## 3. Eligibility (official text)
1. The applicant should be a permanent resident of Madhya Pradesh.
   1. The applicant should be studying in Class 6 to 8.
   1. The student should be studying at a government school.
   1. The student should belong to the Below Poverty Line (BPL) category.
   1. The student's parents' total income from all sources should be less than ₹1,00,000/- per year.
   1. The student should have passed the previous class.

## 4. Machine-checkable criteria (derived, status: `partial`)
- `state eq Madhya Pradesh` — Resident of Madhya Pradesh
- `is_student eq true` — Applicant must be a student _(from: “The applicant should be studying in Class 6 to 8”)_
- `is_bpl eq true` — Must belong to a BPL household _(from: “The student should belong to the Below Poverty Line (BPL) category”)_
- `annual_income lt 100000` — Annual income below ₹1,00,000 _(from: “The student's parents' total income from all sources should be less than ₹1,00,000/- per year”)_

_The official text contains further conditions that are not listed here._

## Application process
Mode: Offline

  - To avail of the benefits under this scheme, eligible students can contact the Principal of their respective government schools/institutions.

**Note:** The profile of the students is entered on the education portal [https://shikshaportal.mp.gov.in/](https://shikshaportal.mp.gov.in/) by the teacher of the educational institution as per the record/certificate provided by the student.

## Required documents
_Not published in the official source for this scheme; check the official page._
