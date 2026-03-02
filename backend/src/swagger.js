const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ระบบประเมินผลบุคลากร API',
      version: '1.0.0',
      description: 'Personnel Evaluation System REST API',
    },
    servers: [{ url: `http://localhost:${process.env.PORT || 3001}` }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Admin - Evaluations', description: 'Admin evaluation management' },
      { name: 'Admin - Assignments', description: 'Admin assignment management' },
      { name: 'Evaluatee', description: 'Evaluatee evidence upload' },
      { name: 'Evaluator', description: 'Evaluator scoring' },
      { name: 'Reports', description: 'Evaluation results' },
    ],
  },
  apis: ['./src/routes/**/*.js', './src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
