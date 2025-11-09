# filename: parse_html_to_dict.py
"""
Outline for a Python module that parses an HTML string into a dictionary.

- parse_html_to_dict(html_str): takes an HTML string and returns a dictionary.
  The middle of the function is intentionally left as an outline where actual
  parsing logic will be implemented later.

- demo(): reads HTML from a hardcoded file path, calls parse_html_to_dict, and
  prints the resulting dictionary.

Run directly: `python3 parse.py`
"""

from typing import Dict, Any

from bs4 import BeautifulSoup
import numpy as np
import pandas as pd
import os


def parse_html_to_dict(html_str: str) -> Dict[str, Any]:
    """
    Convert an HTML string into a dictionary representation.

    Parameters
    ----------
    html_str : str
        A string containing HTML markup.

    Returns
    -------
    Dict[str, Any]
        A dictionary produced from the HTML input.

    Notes
    -----
    This is an outline. The core parsing logic is intentionally left as a
    placeholder to be implemented later.
    """
    if not isinstance(html_str, str):
        raise TypeError("html_str must be a string")

    # Basic pre-validation and normalization steps that are generally useful.
    # You can expand these later as needed.
    normalized_html = html_str.strip()

    # If the caller supplied a path to an existing file, read it. Otherwise
    # treat the argument as the HTML content itself. Use isfile to ensure we
    # only treat a path as a file when it's actually a file (not a directory).
    if os.path.isfile(html_str):
        with open(html_str, 'r', encoding='utf-8') as my_html:
            my_content = my_html.read()
    else:
        my_content = normalized_html

    # Parse the HTML content (whether it came from a file or was passed in
    # directly). The previous version accidentally nested this under the
    # `else` so parsing didn't happen when a filename was supplied.
    sup = BeautifulSoup(my_content, 'lxml')

    name_tag = sup.find_all('p')
    name_tag = name_tag[0].text
    # Capitalize first letter of each word (split by space or hyphen)
    name = name_tag[24:-9].lower()
    # Split by spaces and capitalize each word
    name_parts = []
    for word in name.split(' '):
        # For each word, also handle hyphens
        hyphen_parts = [part.capitalize() for part in word.split('-')]
        name_parts.append('-'.join(hyphen_parts))
    name = ' '.join(name_parts)

    meal_tags = sup.find_all(['th', 'td'])
    lst = [i.text for i in meal_tags]
    shaped_data = np.array(lst).reshape(-1, 5)

    shaped_data = shaped_data[1:]

    df = pd.DataFrame(shaped_data, columns=['Account Name', 'Date and Time', 'Activity Details', 'Amount', 'New Balance'])

    df['Amount'] = df['Amount'].str.replace(r'[^\d.-]', '', regex=True).astype(float)
    
    # Parse date early so we can use it for filtering
    df['Date and Time'] = pd.to_datetime(df['Date and Time'])
    df['Date'] = df['Date and Time'].dt.strftime('%Y-%m-%d')

    dollars_given = df[(df['Account Name'] == 'UMass Dining Dollars') & (df['Activity Details'] == 'Meal Plan Office')]
    dollars_given = dollars_given['New Balance'].max()

    meal_plan = None
    plan_bought = None
    plan_cost = None

    plan_name = df['Account Name'].mode()[0]

    if "Unlimited" in plan_name: 
        if dollars_given == "$250.00":
            plan_bought = "Unlimited 250"
            plan_cost = 3996.00
        elif dollars_given == "$500.00":
            plan_bought = "Unlimited 500"
            plan_cost = 4236.00
        elif dollars_given == "$0.00":
            plan_bought = "Unlimited"
            plan_cost = 3684.00
    else:
        if dollars_given == "$200.00":
            plan_bought = "YCMP Off-Campus 155"
            plan_cost = 2443.00
        elif dollars_given == "$125.00":
            plan_bought = "YCMP Off-Campus 65"
            plan_cost = 1115.00
        elif dollars_given == "$800.00":
            plan_bought = "YCMP On the Go!"
            plan_cost = 842.00
        else:
            plan_bought = "DC Basic"
            plan_cost = 3620.00

    # Find the most recent plan load date to filter dining dollars spending
    plan_loads = df[df['Activity Details'] == 'Meal Plan Office']
    if len(plan_loads) > 0:
        # Get the most recent plan load date
        plan_load_date = plan_loads['Date'].max()
        # Filter dollars spent to only include transactions after the plan was reset
        dollars_spent = df[(df['Amount'] != -1.00) & (df['Amount'] < 0) & (df['Activity Details'] != 'Deposit to Student Debit Plan') & (df['Date'] > plan_load_date)]
    else:
        # Fallback to original logic if no plan load found
        dollars_spent = df[(df['Amount'] != -1.00) & (df['Amount'] < 0) & (df['Activity Details'] != 'Deposit to Student Debit Plan')]
    dollars_spent = sum(dollars_spent['Amount']) * -1

    # Calculate dining dollars spent by location
    dining_dollars_df = df[df['Account Name'] == 'UMass Dining Dollars'].copy()
    dining_dollars_df = dining_dollars_df[dining_dollars_df['Amount'] < 0]
    # Exclude administrative locations
    admin_locations = ['Meal Plan Office', 'Micros Admin']
    dining_dollars_df = dining_dollars_df[~dining_dollars_df['Activity Details'].isin(admin_locations)]
    # Filter to only include transactions after plan was loaded
    if len(plan_loads) > 0:
        dining_dollars_df = dining_dollars_df[dining_dollars_df['Date'] > plan_load_date]
    
    # Strip trailing numbers from location names (checkout numbers don't matter for dining dollars)
    # E.g., "Harvest 1" -> "Harvest", "Tavola 2" -> "Tavola"
    import re
    dining_dollars_df['Location Clean'] = dining_dollars_df['Activity Details'].apply(
        lambda x: re.sub(r'\s+\d+$', '', x).strip()
    )
    
    # Group by cleaned location and sum amounts (convert to positive)
    location_spending_clean = dining_dollars_df.groupby('Location Clean')['Amount'].sum() * -1
    location_spending_clean = location_spending_clean.to_dict()
    
    # Fixing up DCs - dynamically generate mappings for all checkout numbers
    dining_halls = {
        "WorcDC": "worcester",
        "FrankDC": "franklin",
        "HampDC": "hampshire",
        "BerkDC": "berkshire"
    }
    
    name_map = {}
    for dc_prefix, dc_name in dining_halls.items():
        if dc_prefix == "FrankDC":
            # FrankDC1 is grab & go, 2-4 are regular dining
            name_map["FrankDC1"] = "franklin_grab_and_go"
            for checkout_num in range(2, 5):  # Checkout numbers 2-4
                name_map[f"FrankDC{checkout_num}"] = dc_name
        elif dc_prefix == "WorcDC":
            # WorcDC1 is grab & go, 2-4 are regular dining
            name_map["WorcDC1"] = "worcester_grab_and_go"
            for checkout_num in range(2, 5):  # Checkout numbers 2-4
                name_map[f"WorcDC{checkout_num}"] = dc_name
        else:
            for checkout_num in range(1, 5):  # Checkout numbers 1-4
                name_map[f"{dc_prefix}{checkout_num}"] = dc_name

    # print(df['Activity Details'].unique())


    guest_meal_count = df[(df['Account Name'] == '\Guest Meals') & (df['Amount'] != -1.0)]
    guest_meal_count = guest_meal_count['Amount'].iloc[0] if len(guest_meal_count) > 0 else 0

    guest_meals_used = len(df[(df['Account Name'] == '\Guest Meals')]) - guest_meal_count
    guest_meals_used = int(guest_meals_used + guest_meal_count)

    bad_locations = ['PatronImport Location', 'Meal Plan Office', 'Micros Admin', 'AEIT Mobile Reader 1', 'The Grill 2', 'The Grill 1', 'Wasabi 1']

    df = df[~df['Activity Details'].isin(bad_locations)]

    df['Activity Details'] = df['Activity Details'].replace(name_map)
    #print(df['Activity Details'].unique())
    ## Getting Guest Swipes
    guest_meals = df[df['Account Name'] == '\Guest Meals']

    # Fixing up Time (Date and Time already parsed earlier)
    df['Day of Week'] = df['Date and Time'].dt.strftime('%a').str.lower()
    df['Time'] = df['Date and Time'].dt.strftime('%H:%M')

    df = df.drop('Date and Time', axis=1)

    # Separate column for Meal times of day

    def meal_type(time):
        if isinstance(time, str):
            hour = int(time.split(':')[0])
        else:
            hour = time.hour
        if 6 <= hour < 11:
            return 'breakfast'
        elif 11 <= hour < 15:
            return 'lunch'
        else:
            return 'dinner'

    df['Meal Type'] = df['Time'].apply(meal_type)

    ## Earliest/Latest Dining Swipe
    early = df.sort_values(by='Time', ascending=True).iloc[0]
    late = df.sort_values(by='Time', ascending=False).iloc[0]

    earliest_dining_swipe = {
        "date": str(early['Date']), 
        "time": str(early['Time']), 
        "location": early['Activity Details']
    }

    latest_dining_swipe = {
        "date": str(late['Date']), 
        "time": str(late['Time']), 
        "location": late['Activity Details']
    }

    ## First Plan / Recent Plan / Active Days
    # Find when the plan was loaded by looking for "Meal Plan Office" transactions in the original data
    # We need to parse the original HTML again to find the plan load date
    sup_for_plan = BeautifulSoup(my_content, 'lxml')
    meal_tags_for_plan = sup_for_plan.find_all(['th', 'td'])
    lst_for_plan = [i.text for i in meal_tags_for_plan]
    shaped_data_for_plan = np.array(lst_for_plan).reshape(-1, 5)
    shaped_data_for_plan = shaped_data_for_plan[1:]
    df_for_plan = pd.DataFrame(shaped_data_for_plan, columns=['Account Name', 'Date and Time', 'Activity Details', 'Amount', 'New Balance'])
    df_for_plan['Date and Time'] = pd.to_datetime(df_for_plan['Date and Time'])
    df_for_plan['Date'] = df_for_plan['Date and Time'].dt.strftime('%Y-%m-%d')
    
    # Find the most recent plan load date
    plan_loads = df_for_plan[df_for_plan['Activity Details'] == 'Meal Plan Office']
    if len(plan_loads) > 0:
        plan_load_date = plan_loads['Date'].max()
        # Filter to only meals after plan was loaded
        desc = df[df['Date'] > plan_load_date].sort_values('Date', ascending=True)
    else:
        # Fallback to original logic if no plan load found
        desc = df.sort_values('Date', ascending=True)
    
    desc = desc[desc['Activity Details'] != "Deposit to Student Debit Plan"]
    first_meal_swipe = desc['Date'].iloc[0] if len(desc) > 0 else df.sort_values('Date', ascending=True)['Date'].iloc[0]

    asc = df.sort_values('Date', ascending=False)
    asc = asc[asc['Activity Details'] != "Deposit to Student Debit Plan"]
    current_meal_swipe = asc['Date'].iloc[0]

    first_meal_swipe_date = pd.to_datetime(first_meal_swipe)
    current_meal_swipe_date = pd.to_datetime(current_meal_swipe)

    active_days = abs((current_meal_swipe_date - first_meal_swipe_date).days)

    ## Swipes by Dining Hall
    dining_hall_names = ['hampshire', 'franklin', 'worcester', 'berkshire']
    dining_hall_data = {}
    
    for hall in dining_hall_names:
        hall_df = df[df['Activity Details'] == hall]
        dining_hall_data[hall] = {
            'df': hall_df,
            'total': len(hall_df)
        }

    swipe_total = sum(hall['total'] for hall in dining_hall_data.values())

    # Categorize Meals by Location
    meal_types = ['breakfast', 'lunch', 'dinner']
    
    for hall in dining_hall_names:
        hall_df = dining_hall_data[hall]['df']
        dining_hall_data[hall]['by_meal'] = {
            meal: len(hall_df[hall_df['Meal Type'] == meal])
            for meal in meal_types
        }
    
    # Count grab & go swipes for Franklin separately
    frank_grab_and_go_df = df[df['Activity Details'] == 'franklin_grab_and_go']
    frank_grab_and_go_count = len(frank_grab_and_go_df)
    
    # Add grab & go swipes to Franklin's total
    if frank_grab_and_go_count > 0:
        dining_hall_data['franklin']['total'] += frank_grab_and_go_count
        dining_hall_data['franklin']['grab_and_go'] = frank_grab_and_go_count
    else:
        dining_hall_data['franklin']['grab_and_go'] = 0
    
    # Count grab & go swipes for Worcester separately
    worc_grab_and_go_df = df[df['Activity Details'] == 'worcester_grab_and_go']
    worc_grab_and_go_count = len(worc_grab_and_go_df)
    
    # Add grab & go swipes to Worcester's total
    if worc_grab_and_go_count > 0:
        dining_hall_data['worcester']['total'] += worc_grab_and_go_count
        dining_hall_data['worcester']['grab_and_go'] = worc_grab_and_go_count
    else:
        dining_hall_data['worcester']['grab_and_go'] = 0
    
    # Set grab_and_go to 0 for other halls
    for hall in ['hampshire', 'berkshire']:
        dining_hall_data[hall]['grab_and_go'] = 0

    swipe_total = sum(hall['total'] for hall in dining_hall_data.values())

    ## Hypothetical Cost Per Swipe
    meal_costs = {
        'breakfast': 12.50,
        'lunch': 15.00,
        'dinner': 18.00,
    }

    dining_df = df[df['Amount'] == -1.0]
    dining_df['Meal Cost'] = dining_df['Meal Type'].map(meal_costs)
    hypothetical_cost = dining_df['Meal Cost'].sum()


    ## Determining Meal Plan Type
    money_saved_or_lost = hypothetical_cost - plan_cost

    ## Meals per Day (averages)
    dow = df.groupby('Day of Week').size()
    unique_dow = df.groupby('Day of Week')['Date'].nunique()
    avg_meals_daily = (dow / unique_dow).round(1)
    
    # Define days in order for consistent access
    days_of_week = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
    
    # Create a dictionary for day of week data
    dow_data = {}
    for day in days_of_week:
        day_df = df[df['Day of Week'] == day]
        dow_data[day] = {
            'total': len(day_df),
            'avg': avg_meals_daily.get(day, 0.0)
        }
    
    # Calculate overall average
    avg_avg = sum(dow_data[day]['avg'] for day in days_of_week) / 7.0

    ## Ideal Plan

    best_plan = None
    best_dollars = None
    dollars_given = dollars_given.replace('$', '').replace(',', '').strip()
    dollars_given = float(dollars_given)
    dollar_diff = float(dollars_given) - dollars_spent


    if avg_avg >= 3:
        best_plan = "Unlimited DC"
    elif 1.5 < avg_avg < 2:
        best_plan = "DC Basic"
    else:
        best_plan = "DC Basic"


    if dollar_diff < (dollars_given * 0.10):
        best_dollars = " - 500 Dollars"
    elif dollar_diff < (dollars_given * 0.50):
        best_dollars = " - 250 Dollars"
    else:
        best_dollars = " - 0 Dollars"

    best_plan_full = best_plan + best_dollars



    result: dict[str] = {
        # Strings
        "name": name,
        "meal_plan_type": plan_bought,
        "ideal_meal_plan_based_on_swipes": best_plan_full,
        
        # Sub dictionaries
        "earliest_dining_swipe": {
            "date": str(early['Date']),
            "time": str(early['Time']),
            "location": early['Activity Details']
        },
        "latest_dining_swipe": {
            "date": str(late['Date']),
            "time": str(late['Time']),
            "location": late['Activity Details']
        },
        
        # Numerical values
        "swipes": {
            "total": swipe_total,
            "by_dining_hall": {
                hall: {
                    "total": dining_hall_data[hall]['total'],
                    "by_meal_type": {
                        "breakfast": dining_hall_data[hall]['by_meal']['breakfast'],
                        "lunch": dining_hall_data[hall]['by_meal']['lunch'],
                        "dinner": dining_hall_data[hall]['by_meal']['dinner'],
                        "grab_and_go": dining_hall_data[hall]['grab_and_go']
                    }
                }
                for hall in dining_hall_names
            },
            "average_meals_per_day_of_week": {
                day: dow_data[day]['avg']
                for day in days_of_week
            }
        },
        
        # Costs
        "hypothetical_cost_pay_per_swipe": hypothetical_cost,
        "meal_plan_cost": plan_cost,
        "dining_dollars_given": dollars_given,
        "dining_dollars_added_manual": None,
        "dining_dollars_spent": dollars_spent,
        
        # Locations spent (dictionary with numerical values)
        "dining_dollars_spent_by_location": location_spending_clean,
        
        # Guest meals
        "guest_meals": {
            "given": int(guest_meal_count),
            "spent": guest_meals_used
        },
        
        # Dates
        "first_meal_after_plan_loaded": first_meal_swipe,
        "most_recent_meal_this_year": current_meal_swipe,
        "meal_plan_active_days": active_days
    }
    # ----------------------------------------------------------------------
    # return {}
    return result


def demo() -> None:
    """
    Demonstration function that reads HTML from a hardcoded file path,
    calls parse_html_to_dict, and prints the resulting dictionary.
    """
    # Hardcoded HTML file path; update this to your local test file as needed.
    html_file_path = "sample2.html"

    try:
        with open(html_file_path, "r", encoding="utf-8") as f:
            html_str = f.read()
    except FileNotFoundError:
        print(f"Error: File not found at '{html_file_path}'. Please update the path in demo().")
        return
    except OSError as e:
        print(f"Error reading file '{html_file_path}': {e}")
        return

    parsed = parse_html_to_dict(html_str)
    print("Parsed dictionary output:")
    print(parsed)
    return parsed


if __name__ == "__main__":
    demo()
