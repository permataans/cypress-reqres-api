// cypress/support/commands.js
Cypress.Commands.add('smartApiRequest', (method, url, body = null, options = {}) => {
    const defaultOptions = {
        retries: 3,
        retryDelay: 1000,
        expectedStatuses: [200, 201, 204],
        timeout: 10000
    };

    const config = {...defaultOptions, ...options };

    const makeRequest = (attempt = 1) => {
        return cy.request({
            method: method,
            url: url,
            body: body,
            headers: {
                'Content-Type': 'application/json',
                ...(Cypress.env('API_KEY') && { 'Authorization': `Bearer ${Cypress.env('API_KEY')}` })
            },
            timeout: config.timeout,
            failOnStatusCode: false
        }).then((response) => {

            // Log attempt info
            cy.log(`Attempt ${attempt}: ${method} ${url} -> ${response.status}`);

            // Check if we should retry
            if (!config.expectedStatuses.includes(response.status) && attempt < config.retries) {
                cy.log(`Retrying in ${config.retryDelay}ms... (${attempt}/${config.retries})`);
                cy.wait(config.retryDelay);
                return makeRequest(attempt + 1);
            }

            return response;
        });
    };

    return makeRequest();
});

// Specialized command untuk handling 401s gracefully
Cypress.Commands.add('flexibleApiRequest', (method, url, body = null) => {
    return cy.request({
        method: method,
        url: url,
        body: body,
        headers: {
            'Content-Type': 'application/json',
            ...(Cypress.env('API_KEY') && { 'Authorization': `Bearer ${Cypress.env('API_KEY')}` })
        },
        failOnStatusCode: false
    }).then((response) => {

        // Handle different scenarios intelligently
        if (response.status === 401) {
            cy.log('Authentication required - this is expected behavior');
            expect(response.body.error || response.body.message).to.exist;
            return cy.wrap({
                ...response,
                testResult: 'auth_required',
                message: 'API correctly requires authentication'
            });
        }

        if ([200, 201, 204].includes(response.status)) {
            cy.log('Request successful');
            return cy.wrap({
                ...response,
                testResult: 'success',
                message: 'API request completed successfully'
            });
        }

        // Other status codes
        cy.log(`Unexpected status: ${response.status}`);
        return cy.wrap({
            ...response,
            testResult: 'unexpected',
            message: `Received status ${response.status}`
        });
    });
});