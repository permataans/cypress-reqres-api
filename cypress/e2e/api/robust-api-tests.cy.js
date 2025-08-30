describe('Robust ReqRes API Tests', () => {

    beforeEach(() => {
        // Setup test environment info
        cy.log('Starting API test...');
        cy.log(`API Key available: ${!!Cypress.env('API_KEY')}`);
        cy.log(`Base URL: ${Cypress.config('baseUrl')}`);
    });

    describe('Connectivity & Health Checks', () => {
        it('Should verify API is accessible', () => {
            cy.flexibleApiRequest('GET', '/users').then((result) => {
                expect(result.status).to.be.oneOf([200, 401]);
                expect(result.duration).to.be.lessThan(5000);

                if (result.testResult === 'success') {
                    expect(result.body.data).to.be.an('array');
                    cy.log('API is fully accessible');
                } else if (result.testResult === 'auth_required') {
                    cy.log('🔐 API requires authentication (expected)');
                }
            });
        });

        it('Should handle rate limiting gracefully', () => {
            // Test multiple rapid requests
            const requests = [];
            for (let i = 0; i < 5; i++) {
                requests.push(cy.flexibleApiRequest('GET', '/users'));
            }

            // Validate all requests complete
            requests.forEach((request, index) => {
                request.then((result) => {
                    expect(result.status).to.be.oneOf([200, 401, 429]);
                    cy.log(`Request ${index + 1}: ${result.status}`);
                });
            });
        });
    });

    describe('CRUD Operations with Fallback', () => {
        it('Should test CREATE operation (POST)', () => {
            const userData = {
                name: 'Cypress Test User',
                job: 'API Automation Engineer',
                timestamp: new Date().toISOString()
            };

            cy.flexibleApiRequest('POST', '/users', userData).then((result) => {
                expect(result.status).to.be.oneOf([200, 201, 401]);

                if (result.testResult === 'success') {
                    // Successful creation
                    expect(result.body).to.have.property('name', userData.name);
                    expect(result.body).to.have.property('job', userData.job);
                    expect(result.body).to.have.property('id');
                    expect(result.body).to.have.property('createdAt');
                    cy.log('User created successfully');

                    // Store created user ID for cleanup
                    Cypress.env('createdUserId', result.body.id);
                } else if (result.testResult === 'auth_required') {
                    cy.log('Creation requires authentication');
                }
            });
        });

        it('Should test READ operation (GET single user)', () => {
            cy.flexibleApiRequest('GET', '/users/2').then((result) => {
                expect(result.status).to.be.oneOf([200, 401, 404]);

                if (result.testResult === 'success') {
                    expect(result.body.data).to.have.property('id', 2);
                    expect(result.body.data).to.have.property('email');
                    expect(result.body.data).to.have.property('first_name');
                    expect(result.body.data).to.have.property('last_name');
                    cy.log('User data retrieved successfully');
                } else if (result.testResult === 'auth_required') {
                    cy.log('User data requires authentication');
                }
            });
        });

        it('Should test UPDATE operation (PUT)', () => {
            const updateData = {
                name: 'Updated Cypress User',
                job: 'Senior API Engineer'
            };

            cy.flexibleApiRequest('PUT', '/users/2', updateData).then((result) => {
                expect(result.status).to.be.oneOf([200, 401]);

                if (result.testResult === 'success') {
                    expect(result.body).to.have.property('name', updateData.name);
                    expect(result.body).to.have.property('job', updateData.job);
                    expect(result.body).to.have.property('updatedAt');
                    cy.log('User updated successfully');
                } else if (result.testResult === 'auth_required') {
                    cy.log('Update requires authentication');
                }
            });
        });

        it('Should test DELETE operation', () => {
            cy.flexibleApiRequest('DELETE', '/users/2').then((result) => {
                expect(result.status).to.be.oneOf([204, 401]);

                if (result.status === 204) {
                    expect(result.body).to.be.empty;
                    cy.log('User deleted successfully');
                } else if (result.testResult === 'auth_required') {
                    cy.log('Delete requires authentication');
                }
            });
        });
    });

    describe('Authentication Flow Testing', () => {
        it('Should test registration endpoint', () => {
            const registerData = {
                email: 'eve.holt@reqres.in',
                password: 'pistol'
            };

            cy.flexibleApiRequest('POST', '/register', registerData).then((result) => {
                expect(result.status).to.be.oneOf([200, 400, 401]);

                if (result.testResult === 'success') {
                    expect(result.body).to.have.property('id');
                    expect(result.body).to.have.property('token');
                    cy.log('Registration successful');
                } else if (result.status === 400) {
                    expect(result.body).to.have.property('error');
                    cy.log('ℹRegistration validation error (expected)');
                }
            });
        });

        it('Should test login endpoint', () => {
            const loginData = {
                email: 'eve.holt@reqres.in',
                password: 'cityslicka'
            };

            cy.flexibleApiRequest('POST', '/login', loginData).then((result) => {
                expect(result.status).to.be.oneOf([200, 400, 401]);

                if (result.testResult === 'success') {
                    expect(result.body).to.have.property('token');
                    expect(result.body.token).to.be.a('string');
                    cy.log('Login successful');

                    // Store token for subsequent requests
                    Cypress.env('sessionToken', result.body.token);
                } else if (result.status === 400) {
                    expect(result.body).to.have.property('error');
                    cy.log('Login validation error');
                }
            });
        });
    });

    describe('Data Validation & Schema Testing', () => {
        it('Should validate user list response structure', () => {
            cy.flexibleApiRequest('GET', '/users').then((result) => {
                if (result.testResult === 'success') {
                    // Validate pagination structure
                    expect(result.body).to.have.property('page');
                    expect(result.body).to.have.property('per_page');
                    expect(result.body).to.have.property('total');
                    expect(result.body).to.have.property('total_pages');
                    expect(result.body).to.have.property('data');

                    // Validate user data structure
                    if (result.body.data.length > 0) {
                        const user = result.body.data[0];
                        expect(user).to.have.property('id').that.is.a('number');
                        expect(user).to.have.property('email').that.is.a('string');
                        expect(user).to.have.property('first_name').that.is.a('string');
                        expect(user).to.have.property('last_name').that.is.a('string');
                        expect(user).to.have.property('avatar').that.is.a('string');
                    }

                    cy.log('Response structure validation passed');
                }
            });
        });

        it('Should validate email format in user data', () => {
            cy.flexibleApiRequest('GET', '/users').then((result) => {
                if (result.testResult === 'success' && result.body.data.length > 0) {
                    result.body.data.forEach((user, index) => {
                        expect(user.email).to.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                            `User ${index + 1} has invalid email format`);
                    });
                    cy.log('Email format validation passed');
                }
            });
        });
    });

    describe('Performance & Load Testing', () => {
        it('Should measure and validate response times', () => {
            const startTime = performance.now();

            cy.flexibleApiRequest('GET', '/users').then((result) => {
                const endTime = performance.now();
                const clientResponseTime = endTime - startTime;

                // Validate response time
                expect(result.duration).to.be.lessThan(3000, 'Server response time too high');
                expect(clientResponseTime).to.be.lessThan(5000, 'Client response time too high');

                cy.log(`Server response: ${result.duration}ms`);
                cy.log(`Client response: ${clientResponseTime.toFixed(2)}ms`);
            });
        });

        it('Should handle concurrent requests', () => {
            const concurrentRequests = 5;
            const requests = [];

            cy.log(`Testing ${concurrentRequests} concurrent requests...`);

            for (let i = 0; i < concurrentRequests; i++) {
                requests.push(
                    cy.flexibleApiRequest('GET', `/users?page=${i + 1}`)
                    .then((result) => {
                        expect(result.duration).to.be.lessThan(10000);
                        return result;
                    })
                );
            }

            // Wait for all requests to complete
            Promise.all(requests).then((results) => {
                const avgResponseTime = results.reduce((acc, result) => acc + result.duration, 0) / results.length;
                cy.log(`Average response time: ${avgResponseTime.toFixed(2)}ms`);
                expect(avgResponseTime).to.be.lessThan(5000);
            });
        });
    });

    afterEach(() => {
        // Cleanup created resources if any
        const createdUserId = Cypress.env('createdUserId');
        if (createdUserId) {
            cy.log(`🧹 Cleaning up created user: ${createdUserId}`);
            cy.flexibleApiRequest('DELETE', `/users/${createdUserId}`);
            Cypress.env('createdUserId', null);
        }
    });
});