
<?php
// GasolinaLog login and user session API

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // Check the currently logged-in user.
    case 'GET':
        $user = require_login();

        json_out([
            'message' => 'User is logged in',
            'user' => $user
        ]);
        break;

    // Log in a user.
    case 'POST':
        $data = json_in();

        $username = trim((string)($data['username'] ?? ''));
        $password = (string)($data['password'] ?? '');

        if ($username === '' || $password === '') {
            json_out(['error' => 'Username and password are required'], 422);
        }

        $stmt = db()->prepare(
            'SELECT id, full_name, username, password_hash, role
             FROM users
             WHERE username = ?'
        );

        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            json_out(['error' => 'Invalid username or password'], 401);
        }

        login_user($user);

        json_out([
            'message' => 'Login successful',
            'user' => [
                'id' => (int)$user['id'],
                'full_name' => $user['full_name'],
                'username' => $user['username'],
                'role' => $user['role']
            ]
        ]);
        break;

    // Log out the current user.
    case 'DELETE':
        logout_user();

        json_out(['message' => 'Logout successful']);
        break;

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
