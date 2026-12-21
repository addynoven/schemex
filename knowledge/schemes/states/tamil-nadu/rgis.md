---
type: "scheme"
id: "rgis"
slug: "rgis"
title: "Rural Girls’ Incentive Scheme"
ministry: "Backward Classes Most Backward Classes and Minorities Welfare Department"
ministry_ref: "../../../ministries/state-backward-classes-most-backward-classes-and-minorities-welfare-department.md"
government_level: "state"
state: "Tamil Nadu"
category: "Education"
official_source: "https://www.myscheme.gov.in/schemes/rgis"
official_portal: ""
eligibility_parse_status: "partial"
last_verified_at: "2026-12-18"
tags:
  - "Student Finance"
  - "Scholarship"
  - "Incentive"
  - "Rural Development"
---

# Rural Girls’ Incentive Scheme

## 1. Overview
The Scheme provides financial support to girls students of Most Backward Classes (MBC) and Denotified Communities (DNC) studying in rural government or government-aided schools, aimed at encouraging education and reducing school dropouts.

## 2. Benefits
**Cash**

> **Financial Assistance:**

- For 3rd to 5th grade: ₹500/- per annum.
- For 6th grade:  ₹1,000/- per annum.

<br>

## 3. Eligibility (official text)
1. The beneficiary should be a student.
   1. The beneficiary should be a female.
   1. The beneficiary should be a resident of Tamil Nadu (should not be from Chennai District).
   1. The beneficiary should be from a rural area.
   1. The beneficiary should belong to the Most Backward Classes (MBC)/ Denotified Communities (DNC).
   1. The beneficiary should be Studying in classes 3rd to 6th in government or government-aided schools
   1. The beneficiary's parental annual income should not exceed ₹1,00,000/-.

**Note:** 

  - This scheme is implemented in all the Districts except Chennai District.
  - Preference will be given to Girl Children of Widows/ Destitutes.

## 4. Machine-checkable criteria (derived, status: `partial`)
- `state eq Tamil Nadu` — Resident of Tamil Nadu
- `is_student eq true` — Applicant must be a student _(from: “The beneficiary should be a student”)_
- `gender eq female` — Applicant must be female _(from: “The beneficiary should be a female”)_
- `residence_area eq rural` — Residence area: rural _(from: “The beneficiary should be from a rural area”)_
- `caste_category eq obc` — Category: OBC _(from: “The beneficiary should belong to the Most Backward Classes (MBC)/ Denotified Communities (DNC)”)_
- `annual_income lte 100000` — Annual income up to ₹1,00,000 _(from: “The beneficiary's parental annual income should not exceed ₹1,00,000/-”)_

_The official text contains further conditions that are not listed here._

## 5. Exclusions
<br>

## Application process
Mode: Offline

  - The eligible and willing students are requested to contact the Headmaster of the Government/Government Aided Schools concerned in Rural areas.

## Required documents
_Not published in the official source for this scheme; check the official page._
