<?php
namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;

final class LogReservation implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly int $reservationId) {}

    public function handle(): void
    {
        DB::table('operation_events')->insertOrIgnore([
            'reservation_id' => $this->reservationId, 'type' => 'stock.reserved',
        ]);
    }
}
