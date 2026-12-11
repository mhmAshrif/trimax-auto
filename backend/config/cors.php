<?php

$configuredOrigins = env('CORS_ALLOWED_ORIGINS');

$allowedOrigins = $configuredOrigins
    ? array_values(array_filter(array_map(
        static fn (string $origin): string => trim($origin),
        explode(',', $configuredOrigins),
    ), static fn (string $origin): bool => $origin !== ''))
    : ['http://localhost:5173', 'https://trimaxauto.lk'];

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => $allowedOrigins,
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
