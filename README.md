## My system: <GasolinaLog: Gas Station Shift Sales>

**Developer:** <Krystel Jean Moring> (<BSIT-3A>)

### The problem in my own words
Gas stations record pump readings on paper whenever the shift changes. Sometimes, the cash collected does not match the expected sales, and the shortage is only noticed after several days. This system will help the manager track the sales, liters sold, and cash collected for every shift.

### Roles
| Role | What they can do |
| --- | --- |
| <Station Manager> | Manage pumps, set fuel prices, approve shifts, and view sales and variance reports. |
| <Pump Attendant> | Enter opening and closing meter readings and record the cash remitted for their own shift. |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| <Pumps> | id, pump_name, fuel_type, price, status |
| <Shifts> | id, attendant_id, shift_date, opening_time, closing_time, status |
| <Meter Readings> | id, pump_id, shift_id, opening_reading, closing_reading, liters_sold |

### Key feature
The system calculates the liters sold by comparing the opening and closing meter readings. It also calculates the expected sales and checks the difference between the expected amount and the cash remitted. PHP will check these calculations to make sure the results are correct and cannot be changed just by editing the frontend.

### Rules (who can do what)
- <Pump attendants can only enter and manage readings for their own shifts.>
- <Station managers can add, edit, and delete pumps and set fuel prices.>
- <Station managers can approve shifts and view sales and variance reports.>
- <Only logged-in users can access the system based on their assigned roles.>
- <The system must calculate sales and check cash differences using PHP.>   