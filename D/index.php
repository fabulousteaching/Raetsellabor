<?php
ini_set('display_errors', '0');   // PHP-Hinweise nie auf der Seite zeigen (stehen weiter im Fehlerprotokoll des Servers)
// Rätsellabor: /D/ allein zeigt kein Rätsel – zurück zur Startseite. Die digitalen Rätsel liegen in /D/<ID>/.
header('Location: ../', true, 302);
