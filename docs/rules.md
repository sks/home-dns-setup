---
title: "Set rules"
seo_title: "Set a Wi-Fi bedtime and block apps by device"
description: "Set a bedtime, homework hours and blocked apps for each device on your home Wi-Fi, and put the rules in the right order."
---

There are two ways to set rules. You can use Ferrite's own web page, as described here, or
make a file with the [rule builder]({{ '/config/' | relative_url }}) and [apply it]({{ '/config-file/' | relative_url }}). Pick one.

First give your devices clear names on the **Clients** page. Then go to
**Profiles → Add profile**, pick the devices, choose the settings and press
**Save profiles**.

| For | Schedule | Settings |
| --- | --- | --- |
| **Bedtime** | Every day, 21:30 to 07:00 | Turn on **Block everything except allowed** |
| **Homework** | Mon to Fri, 16:00 to 18:00 | In **Blocked services**, pick video, social and games. Turn on SafeSearch and set YouTube to Moderate. |
| **Kids** | None (always on) | Block the services you don't want. Turn on SafeSearch and set YouTube to Moderate. |

## Put them in the right order

Only one profile applies to a device at a time: the first
in the list that is on now. Use the arrows to put them in this order:

1. Bedtime
2. Homework
3. Kids

With Kids at the top, Bedtime and Homework would never take effect.

## Block a device right now

Make a profile with **Block everything except
allowed** on and no schedule, move it to the top, and add the device. The
**Pause** buttons do the opposite: they pause the *filtering*, so everything is allowed.
