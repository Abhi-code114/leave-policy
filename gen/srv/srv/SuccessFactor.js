import cds from '@sap/cds';

export default async function () {
    const api= cds.connect.to('ECEmployeeProfile')

    this.on('READ', '*', async (req) => {
        
        return (await api).run(req.query);
    })
}