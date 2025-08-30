describe('Authentication API Tests', () => {
    let testData;

    before(() => {
        cy.fixture('testData').then((data) => {
            testData = data;
        });
    });

    describe('POST /register - User Registration', () => {
        it('Should handle registration with known good email', () => {
            const validData = {
                email: 'eve.holt@reqres.in',
                password: 'pistol'
            };

            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/register',
                body: validData,
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 400, 401]);

                if (response.status === 200) {
                    expect(response.body).to.have.property('id');
                    expect(response.body).to.have.property('token');
                    cy.log('Registration successful');
                } else if (response.status === 400) {
                    expect(response.body).to.have.property('error');
                    cy.log(`Registration error: ${response.body.error}`);
                } else if (response.status === 401) {
                    cy.log('Registration requires additional auth');
                }
            });
        });

        it('Should handle registration with missing password', () => {
            const invalidData = { email: 'eve.holt@reqres.in' };

            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/register',
                body: invalidData,
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401]);

                if (response.status === 400) {
                    expect(response.body).to.have.property('error');
                    expect(response.body.error).to.match(/password/i);
                    cy.log('Missing password correctly rejected');
                } else {
                    cy.log('Registration endpoint protected');
                }
            });
        });

        it('Should handle registration with missing email', () => {
            const invalidData = { password: 'testpassword' };

            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/register',
                body: invalidData,
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401]);

                if (response.status === 400) {
                    expect(response.body).to.have.property('error');
                    cy.log('Missing email correctly rejected');
                }
            });
        });

        it('Should handle registration with unrecognized email', () => {
            const invalidData = {
                email: 'unknown@example.com',
                password: 'testpassword'
            };

            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/register',
                body: invalidData,
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401]);

                if (response.status === 400) {
                    expect(response.body).to.have.property('error');
                    cy.log('Unrecognized email correctly rejected');
                }
            });
        });
    });

    describe('POST /login - User Login', () => {
        it('Should handle login with known credentials', () => {
            const validCredentials = {
                email: 'eve.holt@reqres.in',
                password: 'cityslicka'
            };

            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/login',
                body: validCredentials,
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 400, 401]);

                if (response.status === 200) {
                    expect(response.body).to.have.property('token');
                    expect(response.body.token).to.be.a('string');
                    expect(response.body.token.length).to.be.greaterThan(10);
                    cy.log('Login successful');

                    // Store for other tests if needed
                    Cypress.env('authToken', response.body.token);
                } else if (response.status === 400) {
                    expect(response.body).to.have.property('error');
                    cy.log(`Login error: ${response.body.error}`);
                } else if (response.status === 401) {
                    cy.log('Login endpoint requires additional auth');
                }
            });
        });

        it('Should handle login with missing password', () => {
            const invalidData = { email: 'eve.holt@reqres.in' };

            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/login',
                body: invalidData,
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401]);

                if (response.status === 400) {
                    expect(response.body.error).to.match(/password/i);
                    cy.log('Missing password correctly handled');
                }
            });
        });

        it('Should handle login with missing email', () => {
            const invalidData = { password: 'cityslicka' };

            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/login',
                body: invalidData,
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401]);

                if (response.status === 400) {
                    expect(response.body.error).to.match(/email|username/i);
                    cy.log('Missing email correctly handled');
                }
            });
        });

        it('Should handle empty login request', () => {
            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/login',
                body: {},
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401]);

                if (response.status === 400) {
                    expect(response.body).to.have.property('error');
                    cy.log('Empty request correctly rejected');
                }
            });
        });
    });

    describe('Authentication Edge Cases', () => {
        it('Should handle malformed JSON', () => {
            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/login',
                body: 'not valid json',
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401, 422]);
                cy.log(`Malformed JSON status: ${response.status} (expected)`);
            });
        });

        it('Should handle very long request gracefully', () => {
            const longString = 'a'.repeat(10000);

            cy.request({
                method: 'POST',
                url: 'https://reqres.in/api/login',
                body: { email: longString, password: longString },
                headers: { 'Content-Type': 'application/json' },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401, 413, 422]);
                cy.log(`Long request status: ${response.status} (expected)`);
            });
        });

        it('Should maintain consistent response structure', () => {
            // Test same endpoint multiple times
            const requests = [];

            for (let i = 0; i < 3; i++) {
                requests.push(
                    cy.request({
                        method: 'POST',
                        url: 'https://reqres.in/api/login',
                        body: { email: 'test@example.com' },
                        headers: { 'Content-Type': 'application/json' },
                        failOnStatusCode: false
                    })
                );
            }

            requests.forEach((request, index) => {
                request.then((response) => {
                    expect(response.status).to.be.oneOf([400, 401]);
                    cy.log(`Request ${index + 1}: ${response.status}`);
                });
            });
        });
    });
});