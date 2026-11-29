
<?php
// GasolinaLog Shift Management API

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: Managers can view all shifts.
    // Attendants can only view their own shifts.
    case 'GET':
        $user = require_login();

        if ($user['role'] === 'manager') {
            $stmt = db()->query(
                'SELECT s.*, u.full_name AS attendant_name
                 FROM shifts s
                 JOIN users u ON s.attendant_id = u.id
                 ORDER BY s.shift_date DESC, s.id DESC'
            );

            json_out($stmt->fetchAll());
        }

        $stmt = db()->prepare(
            'SELECT *
             FROM shifts
             WHERE attendant_id = ?
             ORDER BY shift_date DESC, id DESC'
        );

        $stmt->execute([$user['id']]);

        json_out($stmt->fetchAll());
        break;

    // POST: Attendant creates their own shift.
    case 'POST':
        $user = require_role(['attendant']);

        $data = json_in();

        $shift_date = $data['shift_date'] ?? '';
        $opening_time = $data['opening_time'] ?? '';

        $date = DateTime::createFromFormat('!Y-m-d', (string)$shift_date);
        $time = DateTime::createFromFormat('!H:i:s', (string)$opening_time);

        if (
            !$date ||
            $date->format('Y-m-d') !== $shift_date ||
            !$time ||
            $time->format('H:i:s') !== $opening_time
        ) {
            json_out([
                'error' => 'Valid shift date (YYYY-MM-DD) and opening time (HH:MM:SS) are required'
            ], 422);
        }

        $stmt = db()->prepare(
            "INSERT INTO shifts
             (attendant_id, shift_date, opening_time, status)
             VALUES (?, ?, ?, 'pending')"
        );

        $stmt->execute([
            $user['id'],
            $shift_date,
            $opening_time
        ]);

        json_out([
            'message' => 'Shift created successfully',
            'id' => (int)db()->lastInsertId()
        ], 201);
        break;

    // PUT: Manager approves or rejects a shift.
    case 'PUT':
        require_role(['manager']);

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid shift ID is required'], 400);
        }

        $data = json_in();
        $status = $data['status'] ?? '';

        if (!in_array($status, ['approved', 'rejected'], true)) {
            json_out([
                'error' => 'Status must be approved or rejected'
            ], 422);
        }

        $check = db()->prepare(
            'SELECT id, status FROM shifts WHERE id = ?'
        );

        $check->execute([$id]);
        $shift = $check->fetch();

        if (!$shift) {
            json_out(['error' => 'Shift not found'], 404);
        }

        if ($shift['status'] !== 'pending') {
            json_out([
                'error' => 'Only pending shifts can be approved or rejected'
            ], 409);
        }

        if ($status === 'approved') {
            $check = db()->prepare(
                'SELECT
                    s.closing_time,
                    s.cash_remitted,
                    COUNT(m.id) AS reading_count,
                    SUM(m.closing_reading IS NOT NULL) AS completed_readings
                 FROM shifts s
                 LEFT JOIN meter_readings m ON m.shift_id = s.id
                 WHERE s.id = ?
                 GROUP BY s.id'
            );

            $check->execute([$id]);
            $details = $check->fetch();

            if (
                !$details ||
                !$details['closing_time'] ||
                $details['cash_remitted'] === null ||
                (int)$details['reading_count'] === 0 ||
                (int)$details['completed_readings'] !== (int)$details['reading_count']
            ) {
                json_out([
                    'error' => 'Cannot approve shift until it has closing time, cash remitted, and completed meter readings'
                ], 409);
            }
        }

        $stmt = db()->prepare(
            'UPDATE shifts SET status = ? WHERE id = ?'
        );

        $stmt->execute([$status, $id]);

        json_out([
            'message' => 'Shift ' . $status . ' successfully'
        ]);
        break;

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
