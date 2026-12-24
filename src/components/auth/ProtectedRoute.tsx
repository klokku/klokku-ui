import {PropsWithChildren, useEffect, useState} from "react";
import {paths} from "@/pages/links.ts";
import {getCurrentProfile} from "@/components/auth/ProfileProvider.tsx";
import {useCurrentProfile} from "@/hooks/currentProfileContext.tsx";
import {Navigate} from "react-router-dom";
import {Spinner} from "@/components/ui/spinner.tsx";
import {Button} from "@/components/ui/button.tsx";

const ProtectedRoute = ({children}: PropsWithChildren) => {

    const [isLoading, setIsLoading] = useState(true);
    const [isProfileSet, setIsProfileSet] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isUnavailable, setIsUnavailable] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const {setCurrentProfileUid} = useCurrentProfile();

    useEffect(() => {
            const checkProfileSet = async () => {
                try {
                    const currentProfile = await getCurrentProfile();
                    const profileKnown = currentProfile.uid !== null;
                    setIsProfileSet(profileKnown);

                    if (profileKnown) {
                        setCurrentProfileUid(currentProfile.uid);
                    }
                    setIsAuthenticated(currentProfile.isAuthenticated);
                    setIsUnavailable(false);
                } catch (error) {
                    console.error('Authentication check failed:', error);
                    setIsUnavailable(true);
                } finally {
                    setIsLoading(false);
                }
            };

            checkProfileSet();

        },
        [setCurrentProfileUid, attempt])

    const retry = () => {
        setIsLoading(true);
        setAttempt(previous => previous + 1);
    };

    // Show loading state while checking authentication
    if (isLoading) {
        return (
            <div className="fixed inset-0 flex items-center justify-center bg-background">
                <Spinner className="size-8" />
            </div>
        )
    }

    // Do not redirect to login, because the user may still be logged in
    if (isUnavailable) {
        return (
            <div role="alert" className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-background p-4 text-center">
                <h1 className="text-lg font-semibold">Klokku is temporarily unavailable</h1>
                <p className="text-sm text-muted-foreground">Please try again in a moment.</p>
                <Button onClick={retry}>Retry</Button>
            </div>
        )
    }

    // Redirect to create page if profile is unknown, but the user is authenticated
    if (!isProfileSet && isAuthenticated) {
        // redirect with navigation to paths.createProfile.path
        return <Navigate to={paths.createProfile.path} replace={true} />
    }

    // Redirect to login if not authenticated
    if (!isProfileSet) {
        window.location.href = paths.start.path
        return (
            <div className="fixed inset-0 flex items-center justify-center bg-background">
                <Spinner className="size-8" />
            </div>
        )
    }

    // Render protected content
    return children

};

export default ProtectedRoute;
