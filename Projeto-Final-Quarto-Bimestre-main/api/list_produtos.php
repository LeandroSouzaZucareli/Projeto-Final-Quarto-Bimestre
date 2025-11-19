<?php
header('Content-Type: application/json; charset=utf-8');
require 'config.php';
try {
    // aceita filtro por categoria via query string: ?categoria=ID
    $categoria = isset($_GET['categoria']) && $_GET['categoria'] !== '' ? $_GET['categoria'] : null;

    $baseSql = "SELECT p.id_produto, p.nome, p.descricao, p.preco, p.min_estoque, p.estoque,
           c.id_categoria, c.nome AS categoria_nome,
           f.id_funcionario, f.nome AS funcionario_nome
    FROM produtos p
    LEFT JOIN categoria c ON p.categoria_fk = c.id_categoria
    LEFT JOIN funcionario f ON p.id_funcionario = f.id_funcionario";

    if ($categoria !== null) {
        $sql = $baseSql . " WHERE c.id_categoria = :categoria ORDER BY p.nome";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':categoria' => $categoria]);
    } else {
        $sql = $baseSql . " ORDER BY p.nome";
        $stmt = $pdo->query($sql);
    }

    $prods = $stmt->fetchAll();
    echo json_encode(['ok' => true, 'produtos' => $prods]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
?>