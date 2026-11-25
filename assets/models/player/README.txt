Player buggy
File: buggy.glb (this folder)

Wheels: four separate objects whose names contain "wheel", "tire" or "tyre" (wheel_FL, wheel_FR, wheel_RL, wheel_RR).
        The wheel pivot should be at the wheel centre; the axle is the model's X axis.
Front:  name the front wheels FL/FR or "front" so the game knows which end is the front.
Size:   about 4.4 m long (it is rescaled if it is under 3 m or over 7 m).

Turret (optional, you said you will rig it):
  turret        node that rotates around the vertical axis to follow the auto-aim target.
                Its pivot must sit at its rotation centre; the barrel should point to the car's front when unrotated.
  muzzle_L, muzzle_R   empties at the barrel tips; bullets and muzzle flashes start here.
If no muzzle nodes exist, bullets start at the hood.

Compressed glb (Draco / meshopt) is supported.
