namespace hr.helpdesk;

using { cuid, managed } from '@sap/cds/common';

entity Policies : cuid, managed {
  title    : String(200);
  category : String(100);
  sections : Composition of many PolicySections on sections.policy = $self;
}

entity PolicySections : cuid {
  policy    : Association to Policies;
  sectionNo : String(20);
  heading   : String(200);
  content   : LargeString;
}

entity Holidays : cuid {
  date     : Date;
  name     : String(200);
  location : String(100);
}

entity Roles {
  key ID    : String(30);    // 'developer', 'tester', 'hr', 'manager'
      name  : String(100);
      steps : Composition of many OnboardingSteps on steps.role = $self;
}

@assert.unique: { stepPerRole: [role, step] }
entity OnboardingSteps : cuid {
  role        : Association to Roles;
  step        : Integer;     // order within the role: 1, 2, 3...
  title       : String(200);
  description : String(1000);
}