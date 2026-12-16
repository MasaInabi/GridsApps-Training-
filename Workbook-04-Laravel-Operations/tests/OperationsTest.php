<?php
namespace Tests;

use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\DB;

final class OperationsTest extends TestCase
{
    public function test_token_validation_and_atomic_stock_reservation(): void
    {
        $this->assertSame('operations_test', DB::connection()->getDatabaseName());
        $this->artisan('migrate:fresh', ['--force' => true])->assertSuccessful();
        config(['operations.token' => 'test-operations-token-only', 'queue.default' => 'sync']);
        $customer = DB::table('customers')->insertGetId(['name' => 'Cedar']);
        $order = DB::table('orders')->insertGetId(['customer_id' => $customer]);
        $product = DB::table('products')->insertGetId(['name' => 'Notepad', 'stock' => 4]);
        $url = "/api/orders/$order/reservations";
        $this->getJson('/api/customers')->assertUnauthorized();
        $this->withToken('test-operations-token-only');
        $this->postJson($url, ['product_id' => $product, 'quantity' => 0])->assertUnprocessable();
        $this->postJson($url, ['product_id' => $product, 'quantity' => 3])->assertCreated();
        $this->postJson($url, ['product_id' => $product, 'quantity' => 2])->assertConflict();
        $this->assertDatabaseHas('products', ['id' => $product, 'stock' => 1]);
        $this->assertDatabaseCount('operation_events', 1);
    }
}
