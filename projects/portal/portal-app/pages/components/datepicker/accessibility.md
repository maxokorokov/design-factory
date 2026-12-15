---
order: 4
---

# Accessible naming and instructions

**Built into the component:** The Datepicker provides the relationship between the date input, calendar trigger, and calendar, including the calendar’s expanded and collapsed state.

**What you need to do:** Provide a meaningful accessible name for the calendar trigger that describes its action and context, for example “Open departure date calendar.”

<df-md-img containmode url="/assets/img/components/datepicker/accessibility/naming_light.webp" darkurl="/assets/img/components/datepicker/accessibility/naming_dark.webp" alt="Datepicker accessible naming" widthpx="776" heightpx="264" widthpct="100"></df-md-img>

# Keyboard navigation

Support the demonstrated date → month → date and date → year → month → date routes without a pointer. The keyboard model below is recommended implementation guidance, not verified runtime behavior of the supplied illustrations.

<div class="container-fluid p-0">
<div class="row align-items-center mb-3">
<div class="col-12 col-md-4">
<df-md-img url="/assets/img/components/datepicker/accessibility/keys/tab_shift_tab_light.webp" darkurl="/assets/img/components/datepicker/accessibility/keys/tab_shift_tab_dark.webp" alt="tab and shift + tab keys" widthpx="254" heightpx="152"></df-md-img>
</div>
<div class="col-12 col-md-8">
Move focus between the date input, calendar trigger, and other interactive controls. Tab moves focus forward, while Shift + Tab moves focus backward.
</div>
</div>
<div class="row align-items-center mb-3">
<div class="col-12 col-md-4">
<df-md-img url="/assets/img/components/datepicker/accessibility/keys/enter_light.webp" darkurl="/assets/img/components/datepicker/accessibility/keys/enter_dark.webp" alt="enter key" widthpx="254" heightpx="104"></df-md-img>
</div>
<div class="col-12 col-md-8">
Activate the trigger or header control. In the year chooser, choose a year and continue to months; in the month chooser, choose a month and return to dates. Activate a date according to the product’s confirmation rule.
</div>
</div>
<div class="row align-items-center mb-3">
<div class="col-12 col-md-4">
<df-md-img url="/assets/img/components/datepicker/accessibility/keys/arrows_light.webp" darkurl="/assets/img/components/datepicker/accessibility/keys/arrows_dark.webp" alt="arrow up, arrow down, arrow right and arrow left keys" widthpx="254" heightpx="248"></df-md-img>
</div>
<div class="col-12 col-md-8">
Move focus within the active calendar view. In the date view, move between days. In the month view, move between months. In the year view, move between years.
</div>
</div>
<div class="row align-items-center mb-3">
<div class="col-12 col-md-4">
<df-md-img url="/assets/img/components/datepicker/accessibility/keys/home_end_light.webp" darkurl="/assets/img/components/datepicker/accessibility/keys/home_end_dark.webp" alt="home and end keys" widthpx="254" heightpx="152"></df-md-img>
</div>
<div class="col-12 col-md-8">
In the date, month or year view, move focus to the first or last cell.
</div>
</div>
<div class="row align-items-center mb-3">
<div class="col-12 col-md-4">
<df-md-img url="/assets/img/components/datepicker/accessibility/keys/page_up_down_light.webp" darkurl="/assets/img/components/datepicker/accessibility/keys/page_up_down_dark.webp" alt="page up and page down keys" widthpx="254" heightpx="152"></df-md-img>
</div>
<div class="col-12 col-md-8">
Navigate to the previous or next period. In the date view, move to the previous or next month.
</div>
</div>
<div class="row align-items-center mb-3">
<div class="col-12 col-md-4">
<df-md-img url="/assets/img/components/datepicker/accessibility/keys/escape_light.webp" darkurl="/assets/img/components/datepicker/accessibility/keys/escape_dark.webp" alt="escape key" widthpx="254" heightpx="104"></df-md-img>
</div>
<div class="col-12 col-md-8">
Close the calendar without making an additional selection and return focus to the calendar trigger.
</div>
</div>
</div>

# Focus and reading order

To enhance user experience, ensure that the input, trigger, and calendar elements are arranged in a clear and intuitive sequence. When year or month view is opened, **automatically highlight the current month or year to guide the user**. After selecting a year, direct focus to the most relevant month, and once a month is chosen. This approach maintains context and prevents unexpected focus shifts on the page.

<df-md-alert type="warning" title="When calendar closes">

Ensure that focus returns to the control that triggered the calendar when it closes. Prevent keyboard traps by allowing focus only when necessary for true modal dialogs. Verify that focus remains visible during page or popover scrolling.

</df-md-alert>

# Selection and state announcements

Expose today, the selected date or dates, and unavailable dates **programmatically**. For ranges, communicate the **start and end** and any incomplete selection. Preserve a clear distinction between the **focused date and the selected date**.

Announce the new view and period concisely, for example “Choose year, 2016 to 2027”, then “Choose month, 2026”, then “May 2026”. A month/year choice changes browsing context, not the committed date. Announce the final date or range when it is actually committed, avoiding duplicate speech.

<df-md-img containmode url="/assets/img/components/datepicker/accessibility/date_states_light.webp" darkurl="/assets/img/components/datepicker/accessibility/date_states_dark.webp" alt="Datepicker date states" widthpx="712" heightpx="200" widthpct="100"></df-md-img>

# Errors and constraints

Explain minimum and maximum dates, unavailable periods and range rules **before they cause errors**. Expose unavailable dates as unavailable, with a reason where useful.

**Associate error text** with the relevant field and mark invalid input programmatically. **Preserve the entered value** and explain **how to correct it**, for example “Enter a valid date in YYYY-MM-DD format”.
