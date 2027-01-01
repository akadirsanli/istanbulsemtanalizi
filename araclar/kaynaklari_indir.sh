#!/usr/bin/env bash
# Ham kaynakları ./ham klasörüne indirir (git'e girmez). Kullanım: bash araclar/kaynaklari_indir.sh
set -euo pipefail
mkdir -p ham && cd ham
al(){ [ -d "$2" ] || git -c gc.auto=0 clone -q --depth 1 "https://github.com/$1" "$2"; }
al ercansen/istanbul tuik_2017_2019
al furkanaydin94/mahalle uavt_sinir
al KerimErzengin/safenode-istanbul safenode
al eneskoru96-ctrl/istanbul-mahalle-profilleri mahallem
al zeystein/istanbul-deprem-senaryosu deprem
al Hero4mohamed/Metro-Istanbul-General-City-Map turkmaps
al Interdimensionel-Net/Istanbul-Accessibility-Map-15minwalk walkshed
[ -f ist34.geojson ] || curl -fsSL -o ist34.geojson \
  https://raw.githubusercontent.com/ttezer/turkiye-harita-verisi/HEAD/source/mahalle-manual/34-istanbul/34-istanbul.geojson
