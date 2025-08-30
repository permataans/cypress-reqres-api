// Import commands.js using ES2015 syntax:
import './commands'
import 'cypress-mochawesome-reporter/register';

// Hide fetch/XHR requests from command log
Cypress.on('window:before:load', (win) => {
    win.fetch = null
})