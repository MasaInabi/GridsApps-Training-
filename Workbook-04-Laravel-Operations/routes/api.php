<?php
use App\Http\OperationsController;
use Illuminate\Support\Facades\Route;

Route::middleware('operations')->group(function (): void {
    Route::get('/customers', [OperationsController::class, 'customers']);
    Route::get('/products', [OperationsController::class, 'products']);
    Route::get('/orders', [OperationsController::class, 'orders']);
    Route::post('/orders/{order}/reservations', [OperationsController::class, 'reserve'])->whereNumber('order');
});
