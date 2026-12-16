<?php
namespace App\Http;

use App\Actions\ReserveStock;
use Illuminate\Support\Facades\DB;

final class OperationsController
{
    public function customers() { return RecordResource::collection(DB::table('customers')->select('id', 'name')->orderBy('id')->paginate(25)); }
    public function products() { return RecordResource::collection(DB::table('products')->select('id', 'name', 'stock')->orderBy('id')->paginate(25)); }
    public function orders() { return RecordResource::collection(DB::table('orders')->select('id', 'customer_id')->orderByDesc('id')->paginate(25)); }

    public function reserve(ReserveRequest $request, int $order, ReserveStock $action)
    {
        $payload = $request->validated();
        $record = $action->execute($order, (int) $payload['product_id'], (int) $payload['quantity']);
        return (new RecordResource($record))->response()->setStatusCode(201);
    }
}
