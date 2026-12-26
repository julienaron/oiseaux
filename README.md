# Oiseaux du jardin

Appli pour regarder la caméra de la maison à oiseaux, voir les passages, reconnaître les oiseaux et remplir un album des oiseaux de Provence.

- Les fichiers à la racine forment l'appli, servie par GitHub Pages.
- `serveur/` est une copie de la fonction Supabase « oiseaux ».

Aucune clé ni photo personnelle n'est conservée ici. Les clés sont des secrets Supabase ; l'album reste sur le téléphone.

## Crédits

- Reconnaissance : MobileNetV2 iNaturalist Birds (Google Coral, Apache 2.0), converti en ONNX, avec une dernière couche apprise sur 42 espèces à partir de photos d'iNaturalist. Exécution : ONNX Runtime Web (MIT).
- Photos et chants : iNaturalist, auteurs et licences dans `oiseaux.js`. Plusieurs photos sont en CC BY-NC : pas d'usage commercial. Les photos ont été recadrées.
- Vidéo : hls.js (Apache 2.0). Polices : Grandstander et Nunito (OFL).
