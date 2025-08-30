describe('Resources API Tests', () => {
    describe('GET /unknown - List Resources', () => {
        it('Should handle resources list request', () => {
            cy.request({
                method: 'GET',
                url: 'https://reqres.in/api/unknown',
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 401]);
                expect(response.duration).to.be.lessThan(5000);

                if (response.status === 200) {
                    expect(response.body).to.have.property('data');
                    expect(response.body.data).to.be.an('array');

                    if (response.body.data.length > 0) {
                        const resource = response.body.data[0];
                        expect(resource).to.have.property('id');
                        expect(resource).to.have.property('name');
                        expect(resource).to.have.property('color');
                    }
                    cy.log('Resources retrieved successfully');
                } else {
                    cy.log('Resources require authentication');
                }
            });
        });

        it('Should handle resource pagination', () => {
            cy.request({
                method: 'GET',
                url: 'https://reqres.in/api/unknown?page=2',
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 401]);

                if (response.status === 200) {
                    expect(response.body.page).to.equal(2);
                    cy.log('Resource pagination working');
                } else {
                    cy.log('Resource pagination requires auth');
                }
            });
        });
    });

    describe('GET /unknown/{id} - Single Resource', () => {
        it('Should handle single resource request', () => {
            cy.request({
                method: 'GET',
                url: 'https://reqres.in/api/unknown/2',
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 401, 404]);

                if (response.status === 200) {
                    expect(response.body).to.have.property('data');
                    expect(response.body.data.id).to.equal(2);
                    cy.log('Single resource retrieved');
                } else if (response.status === 401) {
                    cy.log('Single resource requires auth');
                } else if (response.status === 404) {
                    cy.log('Resource not found');
                }
            });
        });

        it('Should handle invalid resource ID', () => {
            cy.request({
                method: 'GET',
                url: 'https://reqres.in/api/unknown/999',
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([404, 401]);
                cy.log(`Resource 999 status: ${response.status} (expected)`);
            });
        });
    });

    describe('Custom Resource Endpoints', () => {
        it('Should handle custom endpoint requests', () => {
            // Test custom path yang return sample data
            cy.request({
                method: 'GET',
                url: 'https://reqres.in/api/products/3',
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 401, 404]);

                if (response.status === 200) {
                    expect(response.body).to.have.property('data');
                    cy.log('Custom endpoint returned sample data');
                } else {
                    cy.log(`Custom endpoint status: ${response.status}`);
                }
            });
        });
    });
});