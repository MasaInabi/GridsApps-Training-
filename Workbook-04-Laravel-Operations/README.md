# Laravel Operations API

Laravel 13, PHP, PostgreSQL, PHPUnit and Laravel Queues.

Create a PostgreSQL database, copy .env.example to .env, and set the database credentials and a random OPERATIONS_TOKEN of at least 24 characters. Run `composer install`, `php artisan key:generate`, `php artisan migrate`, `php artisan serve`, and `php artisan queue:work`. With a dedicated disposable PostgreSQL database, run `vendor/bin/phpunit`.

The API lists customers, products and orders. POST /api/orders/{order}/reservations accepts product_id and quantity. Seed sample customers, orders and products into the local database before demonstrating the endpoint. Authenticated reservation requests go through a policy and request validation. The action decrements available stock atomically and queues one event after commit.
