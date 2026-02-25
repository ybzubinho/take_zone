import swaggerJsdoc from 'swagger-jsdoc';
import type { SwaggerUiOptions } from 'swagger-ui-express';
import fs from 'fs';
import path from 'path';

const loadPathsFromJson = (): Record<string, any> => {
    try {
        const filePath = path.resolve(process.cwd(), 'docs/swagger-paths.json');
        const rawJson = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(rawJson);
        return parsed.paths ?? parsed;
    } catch (error) {
        console.warn('[swagger] Could not load docs/swagger-paths.json. Falling back to empty paths.', error);
        return {};
    }
};

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Comparison App API',
            version: '1.0.0',
            description: 'API documentation for the Comparison App',
        },
        servers: [
            {
                url: '{base_url}/api/V1',
                description: 'Main API server',
                variables: {
                    base_url: {
                        default: 'http://localhost:7070',
                        enum: [
                            'http://localhost:7070',
                            'https://zubair-comparison-app-backend.onrender.com'
                        ]
                    }
                }
            },
            {
                url: '{base_url}/cron',
                description: 'Cron job server',
                variables: {
                    base_url: {
                        default: 'http://localhost:7070',
                        enum: [
                            'http://localhost:7070',
                            'https://zubair-comparison-app-backend.onrender.com'
                        ]
                    }
                }
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
            schemas: {
                User: {
                    type: 'object',
                    properties: {
                        _id: {
                            type: 'string', description: 'User ObjectId',
                        },
                        googleSub: { type: 'number', description: 'Google Unique number (User Identifier)' },
                        name: { type: 'string' },
                        username: { type: 'string' },
                        firstName: { type: 'string' },
                        lastName: { type: 'string' },
                        email: { type: 'string' },
                        dob: { type: 'string', format: 'date' },
                        gender: { type: 'string' },
                        city: { type: 'string' },
                        state: { type: 'string' },
                        zip: { type: 'string' },
                        favoriteTeam: { type: 'string', description: 'Team ObjectId' },
                        mobile: { type: 'string' },
                        image: { type: 'string' },
                        is_active: { type: 'boolean' },
                        role: { type: 'string' },
                        userID: { type: 'string' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' }
                    },
                    required: ['_id', 'name', 'email', 'role']
                },
                Category: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string', description: 'Category ObjectId' },
                        name: { type: 'string' },
                        description: { type: 'string' },
                        slug: { type: 'string' },
                        is_active: { type: 'boolean' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' },
                    },
                    required: ['_id', 'name']
                },
                CategoryShort: {
                    type: 'object',
                    description: 'Short representation returned via populate for categoryId',
                    properties: {
                        _id: { type: 'string', description: 'Category ObjectId' },
                        name: { type: 'string' }
                    },
                    required: ['_id', 'name']
                },
                Player: {
                    type: 'object',
                    properties: {
                        name: { type: 'string' },
                        shortCode: { type: 'string' },
                        image: { type: 'string' },
                        votes: { type: 'number', default: 0 }
                    }
                },
                FeaturedComparison: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string', description: 'FeaturedComparison ObjectId' },
                        categoryId: { $ref: '#/components/schemas/CategoryShort' },
                        title: { type: 'string' },
                        subtitle: { type: 'string' },
                        playerA: { $ref: '#/components/schemas/Player' },
                        playerB: { $ref: '#/components/schemas/Player' },
                        playerC: { $ref: '#/components/schemas/Player' },
                        playerD: { $ref: '#/components/schemas/Player' },
                        totalVotes: { type: 'number' },
                        commentsCount: { type: 'number' },
                        sharesCount: { type: 'number' },
                        is_active: { type: 'boolean' },
                        is_featured: { type: 'boolean' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' }
                    },
                    required: ['_id', 'categoryId', 'title', 'playerA', 'playerB']
                },
                Comment: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string', description: 'Comment ObjectId' },
                        comparisonId: { type: 'string', description: 'FeaturedComparison ObjectId' },
                        parentId: { type: 'string', description: 'Parent Comment ObjectId', nullable: true },
                        userId: { type: 'string', description: 'User ObjectId' },
                        text: { type: 'string' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' }
                    },
                    required: ['_id', 'featuredComparisonId', 'userId', 'content']
                },
                QBPlayer: {
                    type: 'object',
                    properties: {
                        _id: {
                            type: 'string', description: 'QB Player objectId'
                        },
                        name: { type: 'string' },
                        image: { type: 'string' },
                        team: { type: 'string' },
                        teamColor: { type: 'string' },
                        position: { type: 'number' },
                        is_active: { type: 'boolean' }
                    },
                    required: ['_id', 'name']
                },
                TierGroup: {
                    type: 'object',
                    properties: {
                        tier_id: { type: 'string', description: 'Tier ObjectId' },
                        tier_name: { type: 'string' },
                        comment: { type: 'string' },
                        players: { $ref: '#/components/schemas/QBPlayer' }
                    }
                },
                Team: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string', description: 'Team ObjectId' },
                        team_name: { type: 'string' },
                        is_active: { type: 'boolean' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' },
                    },
                    required: ['_id', 'team_name']
                }
            }
        },
        paths: loadPathsFromJson(),
    },
    apis: []
};

export const swaggerSpec = swaggerJsdoc(options);

export const swaggerUiOptions: SwaggerUiOptions = {
    customSiteTitle: 'API Documentation',
    customCss: '.swagger-ui .topbar { display: none }',
    customfavIcon: '/assets/images/favicon.ico',
};