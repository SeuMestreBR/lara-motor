<?php
// Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE
// Entrega uma chave TEMPORÁRIA para a página. A chave verdadeira fica só aqui no servidor.
session_start(); header('Content-Type: application/json'); header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_SESSION['usuario_id'])) { http_response_code(401); exit('{"erro":"Entre no sistema primeiro."}'); } // TROQUE pelo login do seu sistema
$ate = fn($min) => gmdate('Y-m-d\TH:i:s\Z', time() + $min * 60);
$r = @file_get_contents((getenv('LARA_TESTE') ?: 'https://generativelanguage.googleapis.com') . '/v1alpha/auth_tokens', false, stream_context_create(['http' => [
    'method' => 'POST', 'timeout' => 15, 'header' => "Content-Type: application/json\r\nx-goog-api-key: " . getenv('GEMINI_API_KEY'),
    'content' => json_encode(['uses' => 1, 'newSessionExpireTime' => $ate(2), 'expireTime' => $ate(30)])]]));
$chave = $r ? (json_decode($r, true)['name'] ?? '') : '';
if (!$chave) { http_response_code(502); exit('{"erro":"O Google não liberou a chave temporária."}'); }
echo json_encode(['chave' => $chave]);
