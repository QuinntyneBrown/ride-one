# Courses · Telo Ride 1

[L2-195](../../specs/L2.md#l2-195-courses) · [Gallery](../../mocks/pages/courses/default.html) · [Details](../../mocks/pages/courses/details.html)

Search the entire released catalog before windowing. Measure the scroll region and render visible rows plus two above and below. Reset on filter changes, restore the current item and position when returning. Use native controls and arrow keys across rows. Show recent rides first by default. Keep video and existing records accessible.

Class uses one original plan, Laps uses the same plan modulo its duration. The active clock drives the lap recorder, resistance and line. Wrap only course position, keeping sound and ride time continuous. Use native scenery including interactive features, preserve Ride 1 cyclist and release the scene on exit. Keep the still and workout when rendering fails.

## Course releases

Use each map’s name, route, place, thumbnail and rating from the Ride catalog. Validate its stages against the file. Keep the gallery index separate from plan data. Use catalog IDs to retain separate results. The public asset path is courses/<world> with its original extension. Preserve the scene life cycle, camera framing and first-frame fallback. [Prairie Paceline](../../mocks/pages/courses/prairie.html) is the first port.

- [Old Town Criterium](../../mocks/pages/courses/oldtown.html) · Cathedral Circuit · 30:00 · Easy

- [Cliffside Coast](../../mocks/pages/courses/coast.html) · Headland Road · 30:00 · Moderate

- [Neon Docklands](../../mocks/pages/courses/docklands.html) · Harbour Bridges Loop · 30:00 · Moderate

- [Dolomites](../../mocks/pages/courses/dolomites.html) · Val Gardena Valley Road · 30:00 · Hard

Keep gallery state while viewing details. Remove the inactive landmark and its observer, then restore the scroll offset when remounting the filtered list.

### Scenery delivery

On production builds, stage the ported files outside the app before building. Configure a versioned URL in the document and use it for the renderer’s course fetches and Three.js loads. Keep the logical course path for scenery selection. Cache requested files on demand. Local builds resolve the same paths locally. Use the existing still fallback on load failure. Test both paths using a local fixture.

- [Vice City](../../mocks/pages/courses/vicecity.html) · Ocean Drive to the Causeway · 30:00 · Moderate

- [Col du Granit](../../mocks/pages/courses/granite.html) · Col du Granit (no separate route name) · 30:00 · Brutal

- [Sella Ronda](../../mocks/pages/courses/sellaronda.html) · Over/Under Intervals on the Passo Sella · 28:00 · Hard

- [Cinque Terre](../../mocks/pages/courses/cinqueterre.html) · 3 Mins On, 2 Mins Off · 40:00 · Hard

- [Haleakalā](../../mocks/pages/courses/haleakala.html) · Maximum Intensity Hill Climb Efforts · 35:00 · Brutal

- [Adelaide Hills](../../mocks/pages/courses/adelaide.html) · The Willunga road · 30:00 · Moderate

- [Aguascalientes Velodrome](../../mocks/pages/courses/aguascalientes.html) · The pursuit line · 30:00 · Hard

- [Algarve Cliffs](../../mocks/pages/courses/algarve.html) · The clifftop road · 40:00 · Hard

- [Alpe d'Huez](../../mocks/pages/courses/alpe.html) · The 21 hairpins · 20:00 · Hard

- [Amsterdam Canals](../../mocks/pages/courses/amsterdam.html) · Herengracht · 20:00 · Easy

- [Els Àngels, Girona](../../mocks/pages/courses/angels.html) · Santuari dels Àngels · 40:00 · Hard

- [Angkor Temples](../../mocks/pages/courses/angkor.html) · Temple Road · 59:00 · Moderate

- [Angliru](../../mocks/pages/courses/angliru.html) · Cueña les Cabres · 40:00 · Brutal

- [Antwerp Port Sprint](../../mocks/pages/courses/antwerp.html) · Scheldt Quays · 50:00 · Hard

- [Arenberg Forest](../../mocks/pages/courses/arenberg.html) · Trouée d’Arenberg · 25:00 · Hard

- [Philadelphia Art Museum Steps](../../mocks/pages/courses/artmuseum.html) · Benjamin Franklin Parkway · 19:40 · Hard

- [Atacama Desert](../../mocks/pages/courses/atacama.html) · The salar road · 50:00 · Hard

- [Atlantic Ocean Road](../../mocks/pages/courses/atlanticroad.html) · Storseisundet Bridge · 30:00 · Hard

- [Col d'Aubisque](../../mocks/pages/courses/aubisque.html) · Cirque du Litor · 33:00 · Hard

- [Sixth Street, Austin](../../mocks/pages/courses/austin.html) · Sixth Street night crit · 33:40 · Moderate

- [Bathsheba, Barbados](../../mocks/pages/courses/bathsheba.html) · East Coast Road · 25:00 · Easy

- [Bay of Islands Group Ride](../../mocks/pages/courses/bayofislands.html) · Northland bay road · 61:20 · Moderate

- [Beach Road, Melbourne](../../mocks/pages/courses/beachroad.html) · Port Phillip Bay · 45:50 · Moderate

- [Bealach na Bà](../../mocks/pages/courses/bealach.html) · Applecross pass · 22:00 · Hard

- [Big Sur](../../mocks/pages/courses/bigsur.html) · Pacific Coast Highway · 30:00 · Moderate

- [Blackpool Illuminations](../../mocks/pages/courses/blackpool.html) · The Promenade · 14:00 · Moderate

- [Blue Mountains, Jamaica](../../mocks/pages/courses/bluemountains.html) · The coffee road · 35:00 · Hard

- [Blue Ridge Parkway](../../mocks/pages/courses/blueridge.html) · The Parkway · 55:00 · Hard

- [Bondi to Bronte](../../mocks/pages/courses/bondi.html) · The coast walk · 13:30 · Moderate

- [Bonneville Salt Flats](../../mocks/pages/courses/bonneville.html) · Speed Week · 20:00 · Moderate

- [Indianapolis Brickyard](../../mocks/pages/courses/brickyard.html) · The front straight · 30:00 · Moderate

- [Brighton Pride](../../mocks/pages/courses/brighton.html) · Madeira Drive · 30:00 · Moderate

- [Brooklyn Bridge Commute](../../mocks/pages/courses/brooklyn.html) · The Brooklyn Bridge · 25:00 · Moderate

- [The Bund, Shanghai](../../mocks/pages/courses/bund.html) · The Bund promenade · 30:03 · Moderate

- [Sa Calobra, Mallorca](../../mocks/pages/courses/calobra.html) · The Sa Calobra climb · 30:30 · Hard

- [Passo Campolongo](../../mocks/pages/courses/campolongo.html) · The road from Corvara · 21:50 · Hard

- [Cabot Trail](../../mocks/pages/courses/cabot.html) · The Cabot Trail · 60:00 · Hard

- [Central Park Loop](../../mocks/pages/courses/centralpark.html) · Park Drive · 15:00 · Moderate

- [Cherry Blossom Festival, D.C.](../../mocks/pages/courses/cherryblossom.html) · The Tidal Basin loop · 40:00 · Easy

- [Champs-Élysées Finale](../../mocks/pages/courses/champs.html) · The Champs-Élysées · 25:00 · Moderate

- [Chicago Loop Crit](../../mocks/pages/courses/chicago.html) · Wabash Avenue · 20:00 · Moderate

- [Chichén Itzá](../../mocks/pages/courses/chichen.html) · The sacbé · 30:00 · Moderate

- [Lake Como](../../mocks/pages/courses/como.html) · The shore road · 30:00 · Moderate

- [Comuna 13, Medellín](../../mocks/pages/courses/comuna13.html) · The escalator streets · 30:50 · Hard

- [Coney Island Boardwalk](../../mocks/pages/courses/coney.html) · The boardwalk · 19:00 · Easy

- [Copacabana Promenade](../../mocks/pages/courses/copacabana.html) · Avenida Atlântica · 10:00 · Easy

- [Copenhagen Cycle Superhighway](../../mocks/pages/courses/copenhagen.html) · The Supercykelsti · 32:00 · Easy

- [Cornish Harbour](../../mocks/pages/courses/cornwall.html) · The harbour quay · 17:00 · Moderate

- [Cypress Mountain](../../mocks/pages/courses/cypress.html) · Cypress Bowl Road · 43:00 · Hard

- [Yorkshire Dales](../../mocks/pages/courses/dales.html) · The Buttertubs · 52:48 · Hard

- [Daytona Beach Sand](../../mocks/pages/courses/daytona.html) · Tide Line · 20:00 · Easy

- [Death Valley](../../mocks/pages/courses/deathvalley.html) · Badwater Road · 23:00 · Easy

- [Diwali, Marine Drive](../../mocks/pages/courses/diwali.html) · Marine Drive · 25:05 · Easy

- [Dubai Marina](../../mocks/pages/courses/dubai.html) · The marina walk · 20:00 · Moderate

- [Edinburgh Fringe](../../mocks/pages/courses/edinburgh.html) · The Royal Mile · 20:00 · Moderate

- [Engadin Lakes](../../mocks/pages/courses/engadin.html) · The lakes road · 60:00 · Moderate

- [Mount Etna](../../mocks/pages/courses/etna.html) · The Sapienza road · 30:00 · Hard

- [Fenland Time Trial](../../mocks/pages/courses/fens.html) · The drove road · 35:00 · Easy

- [Fish Hill, Cotswolds](../../mocks/pages/courses/fishhill.html) · The Broadway escarpment · 30:00 · Hard

- [Mount Fuji Road](../../mocks/pages/courses/fuji.html) · The Subaru Line · 30:00 · Hard

- [Furka Pass](../../mocks/pages/courses/furka.html) · The Furka hairpins · 45:00 · Hard

- [Col du Galibier](../../mocks/pages/courses/galibier.html) · The pass road · 60:00 · Hard

- [Passo Gardena](../../mocks/pages/courses/gardena.html) · The road from Selva · 20:00 · Hard

- [Ghent Six-Day](../../mocks/pages/courses/ghent.html) · The Kuipke · 10:00 · Moderate

- [Giza Plateau](../../mocks/pages/courses/giza.html) · Plateau Road · 23:00 · Moderate

- [Glasgow World Championships](../../mocks/pages/courses/glasgow.html) · George Square circuit · 30:00 · Hard

- [Glastonbury Fields](../../mocks/pages/courses/glastonbury.html) · The trackway · 25:00 · Moderate

- [Golden Gate Park](../../mocks/pages/courses/goldengate.html) · JFK Drive · 15:00 · Moderate

- [Grand Canyon South Rim](../../mocks/pages/courses/grandcanyon.html) · Desert View Drive · 30:00 · Hard

- [Great Ocean Road](../../mocks/pages/courses/greatocean.html) · The Great Ocean Road · 20:00 · Moderate

- [Han River Parks, Seoul](../../mocks/pages/courses/hanriver.html) · The riverside path · 20:40 · Easy

- [Hardknott Pass](../../mocks/pages/courses/hardknott.html) · The lane over the fells · 25:00 · Brutal

- [Havana Malecón](../../mocks/pages/courses/havana.html) · Malecón · 20:00 · Easy

- [Hoover Dam](../../mocks/pages/courses/hoover.html) · The dam road · 30:00 · Moderate

- [Iceland Ring Road](../../mocks/pages/courses/iceland.html) · Route 1 · 30:00 · Moderate

- [Independence Pass](../../mocks/pages/courses/independence.html) · Highway 82 · 35:00 · Brutal

- [Isle of Man Mountain Course](../../mocks/pages/courses/isleofman.html) · The Mountain Course · 20:00 · Hard

- [Iten, Kenya](../../mocks/pages/courses/iten.html) · The red-dirt road · 40:00 · Hard

- [Holi in Jaipur](../../mocks/pages/courses/jaipur.html) · Johari Bazaar · 20:00 · Hard

- [Trinidad J'Ouvert](../../mocks/pages/courses/jouvert.html) · Frederick Street · 15:00 · Hard

- [Joshua Tree](../../mocks/pages/courses/joshuatree.html) · Park Boulevard · 55:00 · Hard

- [Junkanoo, Nassau](../../mocks/pages/courses/junkanoo.html) · Bay Street · 30:00 · Hard

- [Kīlauea Lava Road](../../mocks/pages/courses/kilauea.html) · Crater Rim Drive · 18:22 · Hard

- [Knicks Championship Parade](../../mocks/pages/courses/knicks.html) · Canyon of Heroes · 17:00 · Hard

- [Kona Ironman](../../mocks/pages/courses/kona.html) · the Queen K · 25:05 · Hard

- [Koppenberg Cobbles](../../mocks/pages/courses/koppenberg.html) · the Koppenberg · 16:00 · Hard

- [Oude Kwaremont](../../mocks/pages/courses/kwaremont.html) · the Kwaremont cobbles · 40:00 · Hard

- [Kyoto Hanami](../../mocks/pages/courses/kyoto.html) · the Philosopher's Path · 25:00 · Moderate

- [Chicago Lakefront Trail](../../mocks/pages/courses/lakefront.html) · the Lakefront Trail · 25:30 · Moderate

- [Lake Louise](../../mocks/pages/courses/lakelouise.html) · the Lake Louise lakeshore · 20:00 · Easy

- [Alto de Letras](../../mocks/pages/courses/letras.html) · the Alto de Letras climb · 48:30 · Hard

- [Lisbon Tram Hills](../../mocks/pages/courses/lisbon.html) · the Alfama lanes · 15:00 · Hard

- [Loire Châteaux](../../mocks/pages/courses/loire.html) · the Loire river lanes · 30:00 · Easy

- [Machu Picchu Road](../../mocks/pages/courses/machupicchu.html) · the Hiram Bingham road · 25:07 · Hard

- [Marina Bay Night](../../mocks/pages/courses/marinabay.html) · the bayfront · 25:00 · Easy

- [Marrakech Medina](../../mocks/pages/courses/marrakech.html) · Jemaa el-Fnaa · 29:50 · Easy

- [Mardi Gras, New Orleans](../../mocks/pages/courses/mardigras.html) · St. Charles Avenue · 20:00 · Easy

- [Mauna Kea](../../mocks/pages/courses/maunakea.html) · the summit road · 60:00 · Hard

- [La Mercè, Barcelona](../../mocks/pages/courses/merce.html) · Via Laietana · 29:55 · Moderate

- [Miami Neon Nights](../../mocks/pages/courses/miami.html) · the neon boulevard · 20:00 · Moderate

- [Moab Slickrock](../../mocks/pages/courses/moab.html) · the slickrock road · 30:00 · Hard

- [Monaco Street Circuit](../../mocks/pages/courses/monaco.html) · the harbour straight · 22:15 · Moderate

- [Montmartre](../../mocks/pages/courses/montmartre.html) · the lanes of the butte · 20:00 · Moderate

- [Montreal Jazz Fest](../../mocks/pages/courses/montreal.html) · Rue Sainte-Catherine · 22:03 · Easy

- [Mont Royal](../../mocks/pages/courses/montroyal.html) · the Camillien-Houde climb · 60:00 · Hard

- [Mount Washington Auto Road](../../mocks/pages/courses/mountwashington.html) · the Auto Road · 30:00 · Hard

- [Día de Muertos Parade](../../mocks/pages/courses/muertos.html) · Paseo de la Reforma · 20:00 · Easy

- [Mulholland Drive](../../mocks/pages/courses/mulholland.html) · Mulholland Drive · 40:00 · Moderate

- [Mur de Huy](../../mocks/pages/courses/murdehuy.html) · Mur de Huy · 26:00 · Hard

- [Napa Vineyards](../../mocks/pages/courses/napa.html) · Napa Vineyards · 20:00 · Easy

- [North Shore, Oahu](../../mocks/pages/courses/northshore.html) · North Shore, Oahu · 20:30 · Easy

- [Notting Hill Carnival](../../mocks/pages/courses/nottinghill.html) · Notting Hill Carnival · 13:45 · Easy

- [Avenida 9 de Julio](../../mocks/pages/courses/nuevedejulio.html) · Avenida 9 de Julio · 40:00 · Moderate

- [Okinawa Coast Road](../../mocks/pages/courses/okinawa.html) · Okinawa Coast Road · 40:00 · Moderate

- [Oktoberfest, Munich](../../mocks/pages/courses/oktoberfest.html) · Oktoberfest, Munich · 24:48 · Easy

- [Oregon Coast](../../mocks/pages/courses/oregon.html) · Highway 101 · 42:00 · Moderate

- [Outback Highway](../../mocks/pages/courses/outback.html) · The Lasseter Highway · 25:00 · Easy

- [Overseas Highway](../../mocks/pages/courses/overseas.html) · Seven Mile Bridge · 20:00 · Easy

- [Torres del Paine](../../mocks/pages/courses/paine.html) · The Pehoé gravel · 29:00 · Hard

- [The Palouse](../../mocks/pages/courses/palouse.html) · The wheat-hill road · 45:00 · Moderate

- [San Fermín, Pamplona](../../mocks/pages/courses/pamplona.html) · Calle Estafeta · 22:00 · Hard

- [Ffordd Pen Llech](../../mocks/pages/courses/penllech.html) · Ffordd Pen Llech · 45:40 · Hard

- [Pike Place at Dawn](../../mocks/pages/courses/pikeplace.html) · The market street · 25:00 · Moderate

- [Playground Park Loop](../../mocks/pages/courses/playground.html) · The park loop · 30:00 · Easy

- [Prague Old Town](../../mocks/pages/courses/prague.html) · The Royal Way · 50:00 · Moderate

- [The Poggio](../../mocks/pages/courses/poggio.html) · The coast road to San Remo · 28:30 · Hard

- [Prospect Park](../../mocks/pages/courses/prospect.html) · The park drive · 30:00 · Moderate

- [Provence Lavender](../../mocks/pages/courses/provence.html) · The Valensole road · 41:00 · Moderate

- [Andalusian White Villages](../../mocks/pages/courses/pueblos.html) · The white-village road · 50:04 · Moderate

- [Old Québec](../../mocks/pages/courses/quebec.html) · The Côte de la Montagne · 30:00 · Moderate

- [La Redoute](../../mocks/pages/courses/redoute.html) · The Redoute · 40:00 · Hard

- [Rome Colosseum Loop](../../mocks/pages/courses/rome.html) · Via dei Fori Imperiali · 33:30 · Moderate

- [Route 66 Desert](../../mocks/pages/courses/route66.html) · Route 66 · 20:00 · Moderate

- [Saguaro Desert](../../mocks/pages/courses/saguaro.html) · the cactus forest loop · 24:40 · Moderate

- [Rio Sambadrome](../../mocks/pages/courses/sambadrome.html) · the Sambadrome runway · 15:00 · Easy

- [Santa Monica Pier](../../mocks/pages/courses/santamonica.html) · the beach path · 20:00 · Easy

- [Sea Point, Cape Town](../../mocks/pages/courses/seapoint.html) · Sea Point Promenade · 20:00 · Easy

- [Passo Sella](../../mocks/pages/courses/sella.html) · The Passo Sella road · 26:00 · Hard

- [Serpentine, Hyde Park](../../mocks/pages/courses/serpentine.html) · Serpentine Road · 15:00 · Easy

- [Seven Sisters Cliffs](../../mocks/pages/courses/sevensisters.html) · The South Downs road · 29:20 · Hard

- [San Francisco Hills](../../mocks/pages/courses/sfhills.html) · Filbert Street · 20:00 · Hard

- [Shibuya Crossing](../../mocks/pages/courses/shibuya.html) · Dogenzaka · 20:00 · Hard

- [Silverstone Track Day](../../mocks/pages/courses/silverstone.html) · The Hangar Straight · 25:30 · Hard

- [Isle of Skye Fog](../../mocks/pages/courses/skye.html) · The Glen Brittle road · 30:00 · Moderate

- [Songkran, Bangkok](../../mocks/pages/courses/songkran.html) · Khao San Road · 27:30 · Hard

- [South Beach Sunrise](../../mocks/pages/courses/southbeach.html) · Ocean Drive · 16:00 · Moderate

- [Calgary Stampede](../../mocks/pages/courses/stampede.html) · Stampede Parade · 30:00 · Hard

- [Stanley Park Seawall](../../mocks/pages/courses/stanleypark.html) · Stanley Park Seawall · 15:00 · Easy

- [Great St Bernard Pass](../../mocks/pages/courses/stbernard.html) · The hospice road · 40:00 · Brutal

- [Stelvio Pass](../../mocks/pages/courses/stelvio.html) · Passo dello Stelvio · 20:00 · Brutal

- [Mongolian Steppe](../../mocks/pages/courses/steppe.html) · The steppe track · 45:00 · Moderate

- [St. Patrick's Day, Dublin](../../mocks/pages/courses/stpatricks.html) · O’Connell Street · 30:01 · Moderate

- [Strade Bianche](../../mocks/pages/courses/strade.html) · The white roads · 20:00 · Hard

- [Strasbourg Christmas Market](../../mocks/pages/courses/strasbourg.html) · The Grande Île · 25:00 · Moderate

- [Suburban Sunrise](../../mocks/pages/courses/suburbia.html) · Maple Avenue · 15:00 · Easy

- [Surfers Paradise](../../mocks/pages/courses/surfers.html) · The Esplanade · 32:00 · Moderate

- [Sydney Harbour Fireworks](../../mocks/pages/courses/sydneyharbour.html) · The Harbour Bridge · 30:00 · Moderate

- [Mount Teide](../../mocks/pages/courses/teide.html) · The caldera road · 30:00 · Hard

- [Mount Tamalpais](../../mocks/pages/courses/tamalpais.html) · The Panoramic Highway · 30:13 · Hard

- [Lake Tahoe](../../mocks/pages/courses/tahoe.html) · The shore road · 45:00 · Moderate

- [Tel Aviv Promenade](../../mocks/pages/courses/telaviv.html) · The Tayelet · 24:00 · Easy

- [Tempelhof Field](../../mocks/pages/courses/tempelhof.html) · The runway · 28:45 · Moderate

- [Teotihuacán](../../mocks/pages/courses/teotihuacan.html) · The Avenue of the Dead · 50:00 · Hard

- [Times Square New Year's Eve](../../mocks/pages/courses/timessquare.html) · Broadway · 20:00 · Moderate

- [Toronto Waterfront Trail](../../mocks/pages/courses/toronto.html) · Queens Quay · 30:00 · Moderate

- [Tremola, Gotthard Pass](../../mocks/pages/courses/tremola.html) · The Tremola · 30:00 · Hard

- [Col du Tourmalet](../../mocks/pages/courses/tourmalet.html) · The road to the col · 26:00 · Hard

- [Trollstigen](../../mocks/pages/courses/trollstigen.html) · Trollstigen · 30:00 · Hard

- [Dutch Tulip Fields](../../mocks/pages/courses/tulips.html) · The bulb fields · 25:00 · Easy

- [Utrecht Bike City](../../mocks/pages/courses/utrecht.html) · The canal wharves · 60:00 · Moderate

- [Valais Ski Stations](../../mocks/pages/courses/valais.html) · The station road · 30:00 · Moderate

- [Valparaíso Stairways](../../mocks/pages/courses/valparaiso.html) · The hillside stairways · 60:00 · Hard

- [Las Vegas Strip](../../mocks/pages/courses/vegas.html) · Las Vegas Boulevard · 20:00 · Hard

- [Pico Veleta](../../mocks/pages/courses/veleta.html) · The Sierra Nevada road · 56:00 · Brutal

- [Lee Valley Velodrome](../../mocks/pages/courses/velodrome.html) · The boards · 20:00 · Hard

- [Venice Beach Boardwalk](../../mocks/pages/courses/venice.html) · Ocean Front Walk · 17:00 · Hard

- [Mont Ventoux](../../mocks/pages/courses/ventoux.html) · Chalet Reynard · 20:00 · Brutal

- [Verona Arena Finale](../../mocks/pages/courses/verona.html) · The arena finale · 60:00 · Hard

- [Victoria Harbour](../../mocks/pages/courses/victoria.html) · The harbourfront · 22:00 · Hard

- [Vienna Ringstrasse](../../mocks/pages/courses/vienna.html) · The Ringstrasse · 35:00 · Hard

- [Westminster Rush Hour](../../mocks/pages/courses/westminster.html) · Westminster Bridge · 15:00 · Hard

- [Winnats Pass](../../mocks/pages/courses/winnats.html) · The Winnats road · 35:28 · Hard

- [Wicklow Gap](../../mocks/pages/courses/wicklow.html) · The Wicklow Gap road · 35:00 · Hard

- [Monte Zoncolan](../../mocks/pages/courses/zoncolan.html) · The Ovaro road · 30:00 · Hard

- [Yosemite Valley](../../mocks/pages/courses/yosemite.html) · Northside Drive · 30:00 · Hard

- [Winterlude, Ottawa](../../mocks/pages/courses/winterlude.html) · The Rideau Canal · 40:00 · Hard
