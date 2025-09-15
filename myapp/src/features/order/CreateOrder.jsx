import { useState } from "react";
import { Form, redirect, useActionData, useNavigation } from "react-router-dom";
import { createOrder } from "../../services/apiRestaurant";
import Button from "../../ui/Button";
import { useDispatch, useSelector } from "react-redux";
import { clearCart, getCart, getTotalCartPrice, getUser } from "../cart/cartSlice";
import EmptyCart from "../cart/EmptyCart";
import store from "../../store";
import { formatCurrency } from "../../utils/helpers";
import { fetchAddress } from "../user/userSlice";

// https://uibakery.io/regex-library/phone-number
const isValidPhone = (str) =>
  /^\+?\d{1,4}?[-.\s]?\(?\d{1,3}?\)?[-.\s]?\d{1,4}[-.\s]?\d{1,4}[-.\s]?\d{1,9}$/.test(
    str
  );

function CreateOrder() {
  const [withPriority, setWithPriority] = useState(false);
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const dispatch = useDispatch();

  //to read the errors returned from the action function.
  const formErrors = useActionData();
  const cart = useSelector(getCart);
  const {username, status:addressStatus, position, address, error:errorAddress} = useSelector((state)=> state.user);
  const isLoadingAddress = addressStatus === "loading";
  const totalCartPrice = useSelector(getTotalCartPrice);
  const priorityPrice = withPriority ? totalCartPrice * 0.2 : 0;
  const totalPrice = totalCartPrice + priorityPrice;


  if(!cart.length) return <EmptyCart />

  return (
    <div className="px-4 py-6">
      <h2 className="text-xl font-semibold mb-8">Ready to order? Let's go!</h2>

      

      {/* <Form method="POST" action="/order/new"> */}
      <Form method="POST">
        <div className="mb-5 flex gap-2 flex-col sm:flex-row sm:items-center">
          <label className="sm:basis-40">First Name</label>
          <input type="text" name="customer" defaultValue={username} required className="input grow" />
        </div>

        <div className="mb-5 flex gap-2 flex-col sm:flex-row sm:items-center">
          <label className="sm:basis-40">Phone number</label>
          <div className="grow">
            <input type="tel" name="phone" required className="input w-full" />
          {formErrors?.phone && <p className="text-xs mt-2 text-red-700 bg-red-100 p-2 rounded-md">{formErrors.phone}</p>}
          </div>
        </div>

        <div className="mb-5 relative flex gap-2 flex-col sm:flex-row sm:items-center">
          <label className="sm:basis-40">Address</label>
          <div className="grow">
            <input 
            type="text" 
            name="address" 
            disabled={isLoadingAddress}
            defaultValue={address}
            required 
            className="input w-full" />
            {addressStatus === "error" && <p className="text-xs mt-2 text-red-700 bg-red-100 p-2 rounded-md">{errorAddress}</p>}
          </div>
          {!position.latitude && !position.longitude && 
          (
            <span className="absolute right-[3px] top-[35px] sm:top-[3px] z-50 md:right-[5px] md:top-[5px]">
             <Button type={"small"} disabled={isLoadingAddress} 
             onClick={(e)=> {
              e.preventDefault();
              dispatch(fetchAddress())
              }}>
              Get Position
             </Button>
          </span>
          )
        }
        </div>

        <div className="mb-12 flex items-center gap-5">
          <input
          className="h-6 w-6 accent-yellow-400 focus:outline-none focus:ring focus:ring-yellow-400 focus:ring-offset-2"
            type="checkbox"
            name="priority"
            id="priority"
            value={withPriority}
            onChange={(e) => setWithPriority(e.target.checked)}
          />
          <label htmlFor="priority" className="font-medium">Want to give your order priority?</label>
        </div>

        <div>
         {/* passing the cartItems as a string in order to use the redux action form method*/}
          <input 
          type="hidden" 
          name="cart" 
          value={JSON.stringify(cart)} />
          <input 
          type="hidden" 
          name="position" 
          value={ position.longitude && position.latitude ? `${position.latitude}, ${position.longitude}`: ``} />
          <Button disabled={isSubmitting || isLoadingAddress} type="primary" >           
            {isSubmitting ? "Placing Order..." : `Order now from ${formatCurrency(totalPrice)}`}
          </Button>
        </div>
      </Form>
    </div>
  );
}

export async function action({request}){
  const formData = await request.formData();
  const data = Object.fromEntries(formData);

  const order = {
    ...data,
    cart: JSON.parse(data.cart),
    priority: data.priority === "true",
  }

  const errors = {}
  if(!isValidPhone(order.phone))
    errors.phone = "Please give us your correct phone number. We might need it to contact you."

  //this is read by the useActionData custom hook in the createOrder component 
  if(Object.keys(errors).length > 0) return errors;

  //if everything is okay, create new order and redirect.
  const newOrder = await createOrder(order);

  //do not overuse;
  //hack to call dispatch in a function;
  store.dispatch(clearCart());
  
  return redirect(`/order/${newOrder.id}`);
}

export default CreateOrder;
