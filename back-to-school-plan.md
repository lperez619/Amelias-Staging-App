# Back to school board plan, @AmeliaCruzx0

## Status as of 29 July 2026

Done: all five boards renamed and given keyword dense descriptions. One pin published
(College Dorm Packing List, to the college board).

Blocked: the remaining 14 pins are not published. The source images carry a
"the tidy nest" watermark and the account is Amelia Cruz. See "Blocker" at the end.


Built 29 July 2026. Source content: `Workflows/TidyNest/pinterest-bulk-upload-FINAL.csv` (46 rows, Cloudinary images already hosted, affiliate links tagged `ameliacruzx0-20`).

## Boards being filled and renamed

### 1. College Essentials & Dorm Life -> College Dorm Essentials and Packing List Ideas

Description:
> College dorm essentials, packing lists and move in day checklists for freshmen. Dorm room must haves, storage pieces that fit a shared room, college care package and dorm gift ideas, plus back to school shopping checklists for university students.

Pins (4):
- College Dorm Packing List: The Storage Stuff Freshmen Actually Need
- Dorm Move In Checklist: The Storage Pieces Freshmen Always Forget
- Dorm Gift Ideas Every Freshman Will Still Use in October
- Gifts for College Students Living in a Tiny Dorm Room

### 2. Dorm Room Decor & Organization -> Dorm Room Organization and Small Space Storage

Description:
> Dorm room organization and storage ideas for tiny shared spaces. Under bed storage and bed risers, over the door organizers, mini fridge bins, no drill dorm storage, and space saving college dorm room ideas that use every inch.

Pins (5):
- Dorm Room Storage Ideas for a Tiny Shared Space
- Dorm Under Bed Storage That Turns Six Inches Into a Second Closet
- Over the Door Organizer Ideas That Free Up Every Dorm Drawer
- Over the Door Storage Ideas for Dorm Rooms With Zero Floor Space
- Mini Fridge Organizer Ideas for a Real Dorm Snack Station

### 3. Study Space & Desk Setup Ideas -> Dorm Desk Setup and Study Space Organization

Description:
> Dorm desk setup and study space organization for students. College desk organization for small desks, desk riser shelves, homework station ideas, cable management, and student desk setups that fit two feet of space.

Pins (3):
- Dorm Desk Setup That Works in Half a Room
- College Desk Organization That Fits Two Feet of Space and Still Holds Everything
- Homework Station Ideas for Homes Without a Spare Office

### 4. Backpacks, Lunch Boxes & Water Bottles -> Backpack Station and School Drop Zone Ideas

Description:
> Backpack station ideas and school morning drop zones. Backpack hooks, cubby benches, entryway organization for kids, family command centers, lunch box and water bottle storage, and after school routines that end the morning scramble.

Pins (1):
- Backpack Station Ideas That End the Morning Scramble

### 5. Entryway And Shoe Storage -> Entryway Organization and Shoe Storage Ideas

Not a back to school board, but empty and it has content waiting.

Description:
> Entryway organization and shoe storage for homes with no mudroom. Shoe storage benches, boot trays, wall hooks, narrow hallway storage, entryway drop zones, and small entryway ideas ready for muddy shoe season.

Pins (2):
- Entryway Organization Ideas for a House With No Mudroom
- Small Entryway Organization Ready for Muddy Shoe Season

## Boards with no content available

Nothing in the pin library matches these, and building them means new product research, new images and new copy:

| Board | Verdict |
| --- | --- |
| Back to School Essentials for Kids | Adjacent to niche, needs new content |
| School Supplies & Creative Learning | Adjacent to niche, needs new content |
| First Day of School Outfits | Off niche, recommend deleting |
| Easy School Lunches & Meal Prep | Off niche, recommend deleting |
| Teacher & Classroom Essentials | Off niche, recommend deleting |
| Gift Ideas For Homebodies | Empty a month, seasonal for Q4 |

The account reads as home organization to Pinterest. Outfits, lunch recipes and classroom supplies pull the topic signal away from that. Leaving them empty is better than filling them with off topic saves, and deleting them is better still.

## Blocker

Three problems surfaced on the first published pin.

1. **Wrong brand watermark.** Every image in the pipeline is stamped "the tidy nest" by
   `TidyNest/add-overlays.ps1` line 70 (`$handle = 'the tidy nest'`). The account is
   Amelia Cruz / Amelia Finds. All 50 `pin-NN-raw.jpg` sources still exist, so changing
   that one line, re-running the script and re-uploading to Cloudinary regenerates them.

2. **Style mismatch.** The best performing pin on the account, Coffee Station Syrup
   Organizer at 38.16k impressions, is a clean lifestyle photo with no text band and no
   watermark. The pipeline images are text-overlay graphics. Different formula from the
   one currently winning. There are 50 un-overlaid `bare-NN.jpg` files available if the
   clean look is preferred.

3. **No title or alt text.** Pins created through the save-from-URL route come out with
   an empty title and empty alt text, confirmed on the published pin. Titles are a
   ranking signal, so each pin needs a follow up edit to set title and alt text.

## Disclosure note

The CSV descriptions end with "As an Amazon Associate I earn from qualifying purchases" but do not open with "(affiliate link)" the way `pins.json` does. Every pin created from this plan gets "(affiliate link)" prepended so it matches the standard already set.
