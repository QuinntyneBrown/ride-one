# 0055. Courses for Class and Laps

Accepted. Supersedes the single-course limits in 0042, 0044, 0047 and 0053. Ship a local list of released courses in Ride catalog order. Use fixed-height virtual rows with a small overscan and responsive column count to bound the DOM without adding CDK to startup (0048). Load plans and scenery separately from gallery images. Scope records to course and mode. Keep original keys for legacy history. No unlocks, races or accounts.

Use the original shared course renderer for the file-based ports from Prairie onwards. Keep its shared code under world and import its scenery modules only on demand. Ride 1 supplies the cyclist, controls and camera. Publish only the selected release’s scenery files and plan. Validate each port with the same parameterized browser test.
