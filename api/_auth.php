
<?php
// GasolinaLog authentication helper
require_once __DIR__ . '/_db.php';

// Get the currently logged-in user from the session.
function current_user(): ?array {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }

    return $_SESSION['user'] ?? null;
}

// Require the user to be logged in.
function require_login(): array {
    $user = current_user();

    if (!$user) {
        json_out(['error' => 'Please log in first'], 401);
    }

    return $user;
}

// Allow only selected roles.
function require_role(array $allowed_roles): array {
    $user = require_login();

    if (!in_array($user['role'], $allowed_roles, true)) {
        json_out(['error' => 'You are not allowed to perform this action'], 403);
    }

    return $user;
}

// Create a login session.
function login_user(array $user): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }

    session_regenerate_id(true);

    $_SESSION['user'] = [
        'id' => (int)$user['id'],
        'full_name' => $user['full_name'],
        'username' => $user['username'],
        'role' => $user['role']
    ];
}

// End the login session.
function logout_user(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }

    $_SESSION = [];
    session_destroy();
}
