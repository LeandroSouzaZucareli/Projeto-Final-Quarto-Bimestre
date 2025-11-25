<?php
header('Content-Type: application/json; charset=utf-8');
require 'config.php';
try {
    // Agrega vendas por categoria (soma quantidade)
    $sql = "SELECT COALESCE(c.nome, 'Sem categoria') AS categoria, SUM(v.quantidade) AS total_vendas
            FROM vendas v
            JOIN produtos p ON v.produto_fk = p.id_produto
            LEFT JOIN categoria c ON p.categoria_fk = c.id_categoria
            GROUP BY c.nome
            ORDER BY total_vendas DESC";
    $stmt = $pdo->query($sql);
    $rows = $stmt->fetchAll();
    echo json_encode(['ok' => true, 'vendas' => $rows]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
?>
