# Changelog

## [0.2.2](https://github.com/BenjaminLucier/maplibre-solidjs/compare/v0.2.1...v0.2.2) (2026-12-24)


### Bug Fixes

* keep a custom layer in place across a style change ([#49](https://github.com/BenjaminLucier/maplibre-solidjs/issues/49)) ([f2f1fe3](https://github.com/BenjaminLucier/maplibre-solidjs/commit/f2f1fe3ba0ac229da40117f84260f33522a74085))

## [0.2.1](https://github.com/BenjaminLucier/maplibre-solidjs/compare/v0.2.0...v0.2.1) (2026-12-24)


### Bug Fixes

* apply changed scrollZoom options ([#33](https://github.com/BenjaminLucier/maplibre-solidjs/issues/33)) ([c08908c](https://github.com/BenjaminLucier/maplibre-solidjs/commit/c08908c05b23d705a0e90e23aeb1933b9b7757fe))
* apply minZoom and maxZoom, or minPitch and maxPitch, changed together ([#32](https://github.com/BenjaminLucier/maplibre-solidjs/issues/32)) ([13963e9](https://github.com/BenjaminLucier/maplibre-solidjs/commit/13963e991bf0f766d651064dcadededa9f0192ec))
* import the published build on a server, and hydrate the map ([#30](https://github.com/BenjaminLucier/maplibre-solidjs/issues/30)) ([9dff768](https://github.com/BenjaminLucier/maplibre-solidjs/commit/9dff76896bd7a0bb1b1477c5561bd6de2b9970b6))
* keep &lt;Source&gt; in control of its source when the style is rebuilt ([#31](https://github.com/BenjaminLucier/maplibre-solidjs/issues/31)) ([173b554](https://github.com/BenjaminLucier/maplibre-solidjs/commit/173b554b10d3d061eb70ba24d23009b2eac9cde2))
* keep a layer's place when it or its source is re-created ([#42](https://github.com/BenjaminLucier/maplibre-solidjs/issues/42)) ([2461f1d](https://github.com/BenjaminLucier/maplibre-solidjs/commit/2461f1dfd40215e779f8d789fbd0ac3b287c28b0))
* keep changed globalState across a style rebuild ([#40](https://github.com/BenjaminLucier/maplibre-solidjs/issues/40)) ([9fc8f85](https://github.com/BenjaminLucier/maplibre-solidjs/commit/9fc8f853e9f8191d41251ef91dcda3d47ecdff9e))
* keep className and offset changes on a marker's popup ([#35](https://github.com/BenjaminLucier/maplibre-solidjs/issues/35)) ([b4d991b](https://github.com/BenjaminLucier/maplibre-solidjs/commit/b4d991bd5274e900ced24b3673175a32f5078deb))
* leave a new style alone when a style property unmounts ([#38](https://github.com/BenjaminLucier/maplibre-solidjs/issues/38)) ([0eed2a8](https://github.com/BenjaminLucier/maplibre-solidjs/commit/0eed2a8bd31269a37b0accd4c6129ad8fe065f2f))
* let a server response finish when a page uses useMapById ([#43](https://github.com/BenjaminLucier/maplibre-solidjs/issues/43)) ([fc8dc7e](https://github.com/BenjaminLucier/maplibre-solidjs/commit/fc8dc7eb095c330ccf96a48dde4b3aa1216c46f9))
* reset removed &lt;Sky&gt; and &lt;Light&gt; properties ([#37](https://github.com/BenjaminLucier/maplibre-solidjs/issues/37)) ([808b307](https://github.com/BenjaminLucier/maplibre-solidjs/commit/808b307eeb39b887ce2813c566f648b9a3a42dfe))
* reset removed clusterRadius and clusterMaxZoom ([#41](https://github.com/BenjaminLucier/maplibre-solidjs/issues/41)) ([40f7426](https://github.com/BenjaminLucier/maplibre-solidjs/commit/40f742661fa520da87d504069bba1956d6f774cb))
* reset removed marker opacities and follow rotationAlignment ([#34](https://github.com/BenjaminLucier/maplibre-solidjs/issues/34)) ([f7c5204](https://github.com/BenjaminLucier/maplibre-solidjs/commit/f7c52044cdbcfd822f43b3d3447de97365a23425))
* switch to a new style after one that failed to load ([#36](https://github.com/BenjaminLucier/maplibre-solidjs/issues/36)) ([5dd6098](https://github.com/BenjaminLucier/maplibre-solidjs/commit/5dd6098993d0d808665bd4f10e9b75b42353b35c))
* unmount a map with images without a development error ([#39](https://github.com/BenjaminLucier/maplibre-solidjs/issues/39)) ([3741e2d](https://github.com/BenjaminLucier/maplibre-solidjs/commit/3741e2d42126d5148b9c2d984df7cf7e37cca96d))

## [0.2.0](https://github.com/BenjaminLucier/maplibre-solidjs/compare/v0.1.0...v0.2.0) (2026-11-19)


### ⚠ BREAKING CHANGES

* require maplibre-gl 6.16 and restore world copies on prop removal ([#10](https://github.com/BenjaminLucier/maplibre-solidjs/issues/10))

### Bug Fixes

* **popup:** don't call onClose when a popup is re-created ([#15](https://github.com/BenjaminLucier/maplibre-solidjs/issues/15)) ([e7a4a95](https://github.com/BenjaminLucier/maplibre-solidjs/commit/e7a4a954d9f49ff01a9f8c40c03b88d59309cc97))
* **popup:** hide a popup left with neither trackPointer nor lngLat ([#14](https://github.com/BenjaminLucier/maplibre-solidjs/issues/14)) ([d5ca2bc](https://github.com/BenjaminLucier/maplibre-solidjs/commit/d5ca2bc0ea0953ec0bc66bf5f71a9fbb23e52654))
* require maplibre-gl 6.16 and restore world copies on prop removal ([#10](https://github.com/BenjaminLucier/maplibre-solidjs/issues/10)) ([c55fdd1](https://github.com/BenjaminLucier/maplibre-solidjs/commit/c55fdd15ac1b5a51825f090f55ab56dad1ad46d9))
* stale marker classes and FeatureState re-runs inside a Source ([#11](https://github.com/BenjaminLucier/maplibre-solidjs/issues/11)) ([d791b59](https://github.com/BenjaminLucier/maplibre-solidjs/commit/d791b599c5bb09d03b43c8d925883a1868f23909))

## 0.1.0 (2026-11-18)


### Features

* **controls:** add Control and MapLibre's built-in controls ([cf5def4](https://github.com/BenjaminLucier/maplibre-solidjs/commit/cf5def4d2134af0bed3581ff377b2318d42961bb))
* **feature-state:** add the FeatureState component ([ac8ac58](https://github.com/BenjaminLucier/maplibre-solidjs/commit/ac8ac585c1366eac349fd6ba34f21210a11d5359))
* **image:** add the MapImage component ([939e32b](https://github.com/BenjaminLucier/maplibre-solidjs/commit/939e32bdb4b8b399aa03a9343ae5c85772331896))
* **layer:** add the Layer and CustomLayer components ([87bb23e](https://github.com/BenjaminLucier/maplibre-solidjs/commit/87bb23e802776709d33b177ae3fd98f9aa8736ec))
* **map:** add props for map state outside MapOptions ([3468bc7](https://github.com/BenjaminLucier/maplibre-solidjs/commit/3468bc790387f66fc8c3a6c44178c32a6ccdca20))
* **map:** add the Map component and useMap ([63ff4df](https://github.com/BenjaminLucier/maplibre-solidjs/commit/63ff4df3074c8b21fa752ed2374f461f9193bf73))
* **marker:** add the Marker and Popup components ([2427552](https://github.com/BenjaminLucier/maplibre-solidjs/commit/2427552cd83f0aefd3e543a74311aeec3efba899))
* **primitives:** add createMapEvent and createMapState ([08f658c](https://github.com/BenjaminLucier/maplibre-solidjs/commit/08f658c567c2739b5fdc081b925060671e7c5d99))
* **provider:** add MapProvider and useMapById ([be279be](https://github.com/BenjaminLucier/maplibre-solidjs/commit/be279bef0a5e47c3d927f2789cfa89c8d9de10b1))
* **site:** add a docs and demo site ([1b1ca1a](https://github.com/BenjaminLucier/maplibre-solidjs/commit/1b1ca1a1ed208b862333395c88cce4ed6de23b9d))
* **source:** add the Source component ([374c21b](https://github.com/BenjaminLucier/maplibre-solidjs/commit/374c21bb192569145b0f19efb678f7443aef7bd4))
* **source:** add tileLodParams ([b8b4fca](https://github.com/BenjaminLucier/maplibre-solidjs/commit/b8b4fca90952554969a2c8565b65511171278a3c))
* **style:** add Sky, Light, Terrain, Projection, Glyphs, FontFaces and Sprite ([a4d5336](https://github.com/BenjaminLucier/maplibre-solidjs/commit/a4d5336cb59e5c6cbb4205f86d5ee9a9cd43e1d8))


### Bug Fixes

* **map:** keep MapLibre's elements when inserting children ([9f71600](https://github.com/BenjaminLucier/maplibre-solidjs/commit/9f716009aac5539ca504caf3cec296486f5e97bf))
* **map:** let the mouse drag the map ([#5](https://github.com/BenjaminLucier/maplibre-solidjs/issues/5)) ([baf7853](https://github.com/BenjaminLucier/maplibre-solidjs/commit/baf7853c6156ff0efa62fb10a6b1059e86fec5ee))
* **site:** fit phone-width screens ([ed9677a](https://github.com/BenjaminLucier/maplibre-solidjs/commit/ed9677a171870f155858db4a612a0d7fdd644c1f))
* stop components re-running each other after adding to the style ([d75eb5e](https://github.com/BenjaminLucier/maplibre-solidjs/commit/d75eb5e10fde2948a5863a51032277f528a50b6a))
