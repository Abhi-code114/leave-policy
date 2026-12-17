namespace successFactor;

using {cuid, managed} from '@sap/cds/common';

entity Employees : managed {

        @mandatory
        @title                        : 'Employe ID'
    key employeeId          : String(100);

        @mandatory
        @title                        : 'Employee Name'
        employeeName        : String(100);

        @mandatory
        @title                        : 'Employee Designation'
        employeeDesignation : String(100);

        @mandatory
        @title                        : 'Employee Department'
        employeeDepartment  : String(100);

        @mandatory
        @assert.format                : '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
        @title                        : 'Employee Email'
        employeeEmail       : String(255);

        @title: 'Employee Phone'
        employeePhone       : String(20);

        @title: 'Date of Joining'
        dateOfJoining       : Date;

        @title                        : 'Employee Salary'
        @Semantics.amount.currencyCode: 'salaryCurrency'
        employeeSalary      : Decimal(15, 2);

        @title: 'Salary Currency'
        salaryCurrency      : String(3);

        @title: 'Project Name'
        projectName         : String(150);

        @mandatory
        @title                        : 'Team Lead'
        teamLead            : Association to TeamLeads;

        @mandatory
        @title                        : 'Manager'
        manager             : Association to Managers;

        @mandatory
        @title                        : 'Reporting Manager'
        reportingManager    : Association to ReportingManagers;

        @title: 'Client'
        client              : Association to Clients;

        leaverequest        : Association to many leaveRequest
                                  on leaverequest.EmployeeId = employeeId;
}


entity TeamLeads : managed {

        @mandatory
        @title        : 'Team Lead ID'
    key teamLeadId          : String(100);

        @mandatory
        @title        : 'Team Lead Name'
        teamLeadName        : String(100);

        @mandatory
        @title        : 'Team Lead Department'
        teamLeadDepartment  : String(100);

        @mandatory
        @assert.format: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
        @title        : 'Team Lead Email'
        teamLeadEmail       : String(255);

        @title: 'Team Lead Designation'
        teamLeadDesignation : String(100);

        @title: 'Team Lead Phone'
        teamLeadPhone       : String(20);

        emp                 : Association to many Employees
                                  on emp.teamLead = $self;

        manager             : Association to Managers;

        reportingManager    : Association to ReportingManagers;

        client              : Association to Clients;
}


entity Managers : managed {

        @mandatory
        @title        : 'Manager ID'
    key managerId          : String(100);

        @mandatory
        @title        : 'Manager Name'
        managerName        : String(100);

        @mandatory
        @assert.format: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
        @title        : 'Manager Email'
        managerEmail       : String(255);

        @title: 'Manager Department'
        managerDepartment  : String(100);

        @title: 'Manager Designation'
        managerDesignation : String(100);

        @title: 'Manager Phone'
        managerPhone       : String(20);

        emp                : Association to many Employees
                                 on emp.manager = $self;

        tls                : Association to many TeamLeads
                                 on tls.manager = $self;

        client             : Association to Clients;

        repostmanager      : Association to ReportingManagers;
}


entity ReportingManagers : managed {

        @mandatory
        @title        : 'Reporting Manager ID'
    key reportingManagerId          : String(100);

        @mandatory
        @title        : 'Reporting Manager Name'
        reportingManagerName        : String(100);

        @mandatory
        @assert.format: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
        @title        : 'Reporting Manager Email'
        reportingManagerEmail       : String(255);

        @title: 'Reporting Manager Department'
        reportingManagerDepartment  : String(100);

        @title: 'Reporting Manager Designation'
        reportingManagerDesignation : String(100);

        @title: 'Reporting Manager Phone'
        reportingManagerPhone       : String(20);

        emp                         : Association to many Employees
                                          on emp.reportingManager = $self;

        tls                         : Association to many TeamLeads
                                          on tls.reportingManager = $self;

        managers                    : Association to many TeamLeads
                                          on managers.reportingManager = $self;

}


entity Clients : managed {

        @mandatory
        @title        : 'Client ID'
    key clientId      : String(100);

        @mandatory
        @title        : 'Client Name'
        clientName    : String(150);

        @mandatory
        @title        : 'Client Email'
        @assert.format: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
        clientEmail   : String(255);

        @title: 'Client Company'
        clientCompany : String(150);

        @title: 'Client Project'
        clientProject : String(150);

        @title: 'Client Phone'
        clientPhone   : String(20);

        emp           : Association to many Employees
                            on emp.client = $self;

        tls           : Association to many TeamLeads
                            on tls.client = $self;

        managers      : Association to many TeamLeads
                            on managers.client = $self

}

entity leaveRequest : cuid, managed {

    @mandatory
    @title: 'Employee ID'
    EmployeeId      : String(100);

    @mandatory
    @title: 'Leave Type'
    LeaveType       : String(50);

    @title: 'Description'
    Description     : String(256);

    @mandatory
    @title: 'Start Date'
    StartDate       : Date;

    @mandatory
    @title: 'End Date'
    EndDate         : Date;

    @readonly
    @title: 'Total days'
    TotalDays       : Integer;

    @readonly
    @title: 'Lead Comments'
    LeadCommits     : String(256);

    @readonly
    @title: 'Reamining Leaves'
    ReaminingLeaves : Integer;

    @readonly
    @title: 'Status'
    Status          : String enum {
        Draft = 'Draft';
        Submit = 'Submit';
        Approve = 'Approve';
        Reject = 'Reject';
    } default 'Submit';

    emp             : Association to Employees
                          on emp.employeeId = EmployeeId;
}
