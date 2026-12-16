<?php
namespace App\Actions;

use App\Jobs\LogReservation;
use Illuminate\Support\Facades\DB;

final class ReserveStock
{
    public function execute(int $order, int $product, int $quantity): object
    {
        return DB::transaction(function () use ($order, $product, $quantity) {
            abort_unless(DB::table('orders')->where('id', $order)->exists(), 404, 'Order not found.');
            abort_unless(DB::table('products')->where('id', $product)->exists(), 404, 'Product not found.');
            $changed = DB::table('products')->where('id', $product)->where('stock', '>=', $quantity)->decrement('stock', $quantity);
            abort_unless($changed === 1, 409, 'Insufficient stock.');
            $id = DB::table('reservations')->insertGetId(['order_id' => $order, 'product_id' => $product, 'quantity' => $quantity]);
            LogReservation::dispatch($id)->afterCommit();
            return DB::table('reservations')->find($id);
        }, 3);
    }
}
