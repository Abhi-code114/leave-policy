using successFactor from '../db/leave-policy';
@path: '/admin'
service AdminService {

    @odata.draft.enabled
    entity Employees         as projection on successFactor.Employees;

    @odata.draft.enabled
    entity TeamLeads         as projection on successFactor.TeamLeads;

    @odata.draft.enabled
    entity Managers          as projection on successFactor.Managers;

    @odata.draft.enabled
    entity ReportingManagers as projection on successFactor.ReportingManagers;

    @odata.draft.enabled
    entity Clients           as projection on successFactor.Clients;


    @odata.draft.enabled
    entity leaveRequest      as projection on successFactor.leaveRequest
    
}

//Employee ID is filled automatically from the logged-in user
annotate AdminService.leaveRequest with {
    EmployeeId @Common.FieldControl: #ReadOnly;
};

