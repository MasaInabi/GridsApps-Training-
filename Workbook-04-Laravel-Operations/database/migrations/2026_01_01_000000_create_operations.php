<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) { $table->id(); $table->string('name'); });
        Schema::create('products', function (Blueprint $table) { $table->id(); $table->string('name'); $table->integer('stock'); });
        Schema::create('orders', function (Blueprint $table) { $table->id(); $table->foreignId('customer_id')->constrained()->index(); });
        Schema::create('reservations', function (Blueprint $table) {
            $table->id(); $table->foreignId('order_id')->constrained()->index();
            $table->foreignId('product_id')->constrained()->index(); $table->integer('quantity');
        });
        Schema::create('operation_events', function (Blueprint $table) {
            $table->foreignId('reservation_id')->constrained()->primary(); $table->string('type');
        });
        Schema::create('jobs', function (Blueprint $table) {
            $table->bigIncrements('id'); $table->string('queue')->index(); $table->longText('payload');
            $table->unsignedTinyInteger('attempts'); $table->unsignedInteger('reserved_at')->nullable();
            $table->unsignedInteger('available_at'); $table->unsignedInteger('created_at');
        });
        DB::statement('ALTER TABLE products ADD CONSTRAINT nonnegative_stock CHECK (stock >= 0)');
        DB::statement('ALTER TABLE reservations ADD CONSTRAINT positive_quantity CHECK (quantity > 0)');
    }

    public function down(): void
    {
        foreach (['jobs', 'operation_events', 'reservations', 'orders', 'products', 'customers'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
